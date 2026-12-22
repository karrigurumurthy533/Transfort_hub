import { ImageManipulator, SaveFormat } from 'expo-image-manipulator';
import type { DetectedFace } from '@rbayuokt/expo-face-vision';
import { decode } from 'jpeg-js';
import type { TfliteModel } from 'react-native-fast-tflite';

type Crop = { x: number; y: number; width: number; height: number };

const SUNGLASSES_THRESHOLD = 0.5;
const FACE_COVERING_THRESHOLD = 0.5;

function cropInsideImage(crop: Crop, imageWidth: number, imageHeight: number): Crop {
  const x = Math.max(0, Math.min(imageWidth - 1, Math.floor(crop.x)));
  const y = Math.max(0, Math.min(imageHeight - 1, Math.floor(crop.y)));
  const right = Math.max(x + 1, Math.min(imageWidth, Math.ceil(crop.x + crop.width)));
  const bottom = Math.max(y + 1, Math.min(imageHeight, Math.ceil(crop.y + crop.height)));
  return { x, y, width: right - x, height: bottom - y };
}

function cropCenteredOnPoint(point: { x: number; y: number }, width: number, height: number, imageWidth: number, imageHeight: number): Crop {
  return cropInsideImage({ x: point.x - width / 2, y: point.y - height / 2, width, height }, imageWidth, imageHeight);
}

function decodeBase64(base64: string) {
  const binary = atob(base64);
  const bytes = new Uint8Array(binary.length);
  for (let index = 0; index < binary.length; index += 1) bytes[index] = binary.charCodeAt(index);
  return decode(bytes, { useTArray: true, maxMemoryUsageInMB: 32 });
}

async function cropToChw(uri: string, crop: Crop, width: number, height: number): Promise<Float32Array> {
  const image = await ImageManipulator.manipulate(uri)
    .crop({ originX: crop.x, originY: crop.y, width: crop.width, height: crop.height })
    .resize({ width, height })
    .renderAsync();
  const result = await image.saveAsync({ base64: true, compress: 1, format: SaveFormat.JPEG });
  if (!result.base64) throw new Error('Could not prepare the photo for local validation.');
  const pixels = decodeBase64(result.base64);
  const planeSize = width * height;
  const chw = new Float32Array(planeSize * 3);
  for (let pixel = 0; pixel < planeSize; pixel += 1) {
    const rgba = pixel * 4;
    chw[pixel] = pixels.data[rgba] / 255;
    chw[planeSize + pixel] = pixels.data[rgba + 1] / 255;
    chw[planeSize * 2 + pixel] = pixels.data[rgba + 2] / 255;
  }
  return chw;
}

function asArrayBuffer(data: Float32Array): ArrayBuffer {
  return data.buffer.slice(data.byteOffset, data.byteOffset + data.byteLength) as ArrayBuffer;
}

function chwToHwc(data: Float32Array, width: number, height: number, batchSize = 1): Float32Array {
  const planeSize = width * height;
  const sampleSize = planeSize * 3;
  const hwc = new Float32Array(data.length);
  for (let batch = 0; batch < batchSize; batch++) {
    const sampleOffset = batch * sampleSize;
    for (let pixel = 0; pixel < planeSize; pixel++) {
      const outputOffset = sampleOffset + pixel * 3;
      hwc[outputOffset] = data[sampleOffset + pixel];
      hwc[outputOffset + 1] = data[sampleOffset + planeSize + pixel];
      hwc[outputOffset + 2] = data[sampleOffset + planeSize * 2 + pixel];
    }
  }
  return hwc;
}

function tensorInputBuffers(model: TfliteModel, head: Float32Array, eyes: Float32Array, mouth: Float32Array): ArrayBuffer[] {
  return model.inputs.map((input) => {
    const shape = input.shape.join('x');
    if (shape === '1x3x48x48') return asArrayBuffer(head);
    if (shape === '1x48x48x3') return asArrayBuffer(chwToHwc(head, 48, 48));
    if (shape === '2x3x24x40') return asArrayBuffer(eyes);
    if (shape === '2x24x40x3') return asArrayBuffer(chwToHwc(eyes, 40, 24, 2));
    if (shape === '1x3x30x48') return asArrayBuffer(mouth);
    if (shape === '1x30x48x3') return asArrayBuffer(chwToHwc(mouth, 48, 30));
    throw new Error('The bundled photo model has an unsupported input shape: ' + shape);
  });
}

function probability(output: ArrayBuffer | undefined): number {
  if (!output || output.byteLength < Float32Array.BYTES_PER_ELEMENT) throw new Error('The photo model returned an invalid result.');
  return new Float32Array(output)[0];
}

async function validateFaceAttributes(uri: string, face: DetectedFace, imageWidth: number, imageHeight: number, model: TfliteModel): Promise<string | null> {
  const bounds = face.bounds;
  const headCrop = cropInsideImage({
    x: bounds.x - bounds.width * 0.1,
    y: bounds.y - bounds.height * 0.05,
    width: bounds.width * 1.2,
    height: bounds.height * 1.1,
  }, imageWidth, imageHeight);
  const head = await cropToChw(uri, headCrop, 48, 48);

  const leftEye = face.landmarks?.leftEye;
  const rightEye = face.landmarks?.rightEye;
  if (!leftEye || !rightEye) return 'We could not inspect the eye area. Please look directly at the camera and retake the photo.';
  const eyeWidth = bounds.width * 0.32;
  const eyeHeight = bounds.height * 0.2;
  const eyeInputs = new Float32Array(2 * 3 * 24 * 40);
  const eyeSize = 3 * 24 * 40;
  eyeInputs.set(await cropToChw(uri, cropCenteredOnPoint(leftEye, eyeWidth, eyeHeight, imageWidth, imageHeight), 40, 24), 0);
  eyeInputs.set(await cropToChw(uri, cropCenteredOnPoint(rightEye, eyeWidth, eyeHeight, imageWidth, imageHeight), 40, 24), eyeSize);

  const mouthLeft = face.landmarks?.leftMouth;
  const mouthRight = face.landmarks?.rightMouth;
  const mouthCenter = mouthLeft && mouthRight
    ? { x: (mouthLeft.x + mouthRight.x) / 2, y: (mouthLeft.y + mouthRight.y) / 2 }
    : { x: bounds.x + bounds.width / 2, y: bounds.y + bounds.height * 0.7 };
  const mouth = await cropToChw(uri, cropCenteredOnPoint(mouthCenter, bounds.width * 0.58, bounds.height * 0.24, imageWidth, imageHeight), 48, 30);
  const outputs = await model.run(tensorInputBuffers(model, head, eyeInputs, mouth));

  const sunglassIndex = model.outputs.findIndex((output) => /sunglass/i.test(output.name));
  const maskIndex = model.outputs.findIndex((output) => /mask/i.test(output.name));
  const sunglassesProbability = probability(outputs[sunglassIndex >= 0 ? sunglassIndex : 2]);
  const coveringProbability = probability(outputs[maskIndex >= 0 ? maskIndex : 1]);
  if (sunglassesProbability >= SUNGLASSES_THRESHOLD) return 'Sunglasses detected. Please remove them and capture again.';
  if (coveringProbability >= FACE_COVERING_THRESHOLD) return 'Your face is covered. Please uncover your face and retake the photo.';
  return null;
}

export async function validateDriverPhotoOnDevice(uri: string, model: TfliteModel): Promise<string | null> {
  let faceVision: typeof import('@rbayuokt/expo-face-vision');
  try {
    faceVision = await import('@rbayuokt/expo-face-vision');
  } catch {
    return 'Photo validation needs the Srirangam Logistics development app. Install that app, then scan this QR again.';
  }
  const { analyzeFaceQuality, detectFaces, isLookingForward, measureFaceRegion } = faceVision;
  const detection = await detectFaces(uri, { performanceMode: 'accurate', landmarks: true });
  if (detection.faces.length === 0) return 'No face detected. Please capture a clear photo of yourself.';
  if (detection.faces.length !== 1) return 'More than one face detected. Only the registered driver should be in the photo.';

  const face = detection.faces[0];
  const bounds = face.bounds;
  if (bounds.width / detection.image.width < 0.25 || bounds.height / detection.image.height < 0.25) {
    return 'Move closer so your face is sufficiently large and clearly visible.';
  }
  if (!face.headPose || !isLookingForward(face, { maxYaw: 15, maxPitch: 15, maxRoll: 15 })) {
    return 'Look directly at the camera and capture again.';
  }

  const stats = await measureFaceRegion(uri, face);
  const quality = analyzeFaceQuality(face, { image: detection.image, stats }, {
    maxYaw: 15,
    maxPitch: 15,
    maxRoll: 15,
    thresholds: { tooDark: 0.25, tooBright: 0.9, tooBlurry: 0.6 },
  });
  if (!quality.fullyInsideFrame) return 'Keep your full face inside the frame and capture again.';
  if (quality.tooDark) return 'Photo is too dark. Move to better lighting and capture again.';
  if (quality.tooBright) return 'Photo is overexposed. Move to even lighting and capture again.';
  if (quality.tooBlurry) return 'Photo is blurry. Hold still and capture again.';

  return validateFaceAttributes(uri, face, detection.image.width, detection.image.height, model);
}

export async function validateHumanPresenceOnDevice(uri: string): Promise<string | null> {
  let faceVision: typeof import('@rbayuokt/expo-face-vision');
  try {
    faceVision = await import('@rbayuokt/expo-face-vision');
  } catch {
    return 'Human photo validation needs the Srirangam Logistics development app. Install that app and try again.';
  }

  const detection = await faceVision.detectFaces(uri, { performanceMode: 'accurate' });
  if (detection.faces.length === 0) return 'No person detected. Take a clear photo that includes your face.';
  if (detection.faces.length > 1) return 'More than one person detected. Take a photo with only you in it.';
  const face = detection.faces[0];
  if (face.bounds.width / detection.image.width < 0.15 || face.bounds.height / detection.image.height < 0.15) {
    return 'Move closer so your face is clearly visible in the photo.';
  }
  return null;
}
