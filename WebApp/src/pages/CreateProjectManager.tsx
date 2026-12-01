import React, { useState, type DragEvent, type FormEvent } from 'react';
import axios from 'axios';
import { useNavigate } from 'react-router-dom';
import { createProjectManagerApi } from '../api/api.js';
type DocumentType = 'aadhaar' | 'pan' | 'other';
type DocumentProof = { document_type: DocumentType; file_name: string; mime_type: string; data_url: string };
const maxDocumentSize = 500 * 1024;

export function CreateProjectManager() {
  const [documents, setDocuments] = useState<DocumentProof[]>([]);
  const [draggingDocument, setDraggingDocument] = useState<DocumentType | null>(null);
  const navigate = useNavigate();
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [gender, setGender] = useState('');
  const [mobileNumber, setMobileNumber] = useState('');
  const [fullAddress, setFullAddress] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [createdCode, setCreatedCode] = useState('');

  function readDocument(file: File, documentType: DocumentType): Promise<DocumentProof> {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => typeof reader.result === 'string'
        ? resolve({ document_type: documentType, file_name: file.name, mime_type: file.type || 'application/octet-stream', data_url: reader.result })
        : reject(new Error(`Could not read ${file.name}.`));
      reader.onerror = () => reject(new Error(`Could not read ${file.name}.`));
      reader.readAsDataURL(file);
    });
  }

  async function addDocuments(documentType: DocumentType, files: FileList | null) {
    if (!files?.length) return;
    setError('');
    try {
      const selectedFiles = Array.from(files);
      if (selectedFiles.some((file) => file.size > maxDocumentSize)) {
        throw new Error('Each document must be 500 KB or smaller.');
      }
      const existing = documents.filter((document) => document.document_type !== documentType);
      if (selectedFiles.length > 4 - existing.length) throw new Error('Upload up to four documents total.');
      const loaded = await Promise.all(selectedFiles.map((file) => readDocument(file, documentType)));
      setDocuments([...existing, ...loaded]);
    } catch (uploadError) {
      setError(uploadError instanceof Error ? uploadError.message : 'Could not read the selected documents.');
    }
  }

  function removeDocument(fileName: string, documentType: DocumentType) {
    setDocuments((current) => current.filter((document) => document.file_name !== fileName || document.document_type !== documentType));
  }

  function handleDocumentDrop(event: DragEvent<HTMLElement>, documentType: DocumentType) {
    event.preventDefault();
    setDraggingDocument(null);
    void addDocuments(documentType, event.dataTransfer.files);
  }
  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true);
    setError('');
    try {
      const response = await createProjectManagerApi({
        full_name: fullName,
        email,
        document_proofs: documents,
        ...(gender ? { gender } : {}),
        ...(mobileNumber ? { mobile_number: mobileNumber } : {}),
        ...(fullAddress ? { full_address: fullAddress } : {}),
      });
      setCreatedCode(response.user.user_code);
    } catch (requestError) {
      if (axios.isAxiosError<{ error?: { message?: string } }>(requestError)) {
        setError(requestError.response?.data?.error?.message || (requestError.response
          ? 'Could not create the Project Manager. Please check the submitted details and try again.'
          : 'Could not reach the API. Check the production API URL, CORS settings, and server status.'));
      } else {
        setError('Could not create the Project Manager. Please try again.');
      }
    } finally {
      setBusy(false);
    }
  }

  return <section className="create-pm-page create-um-page">
    {createdCode ? (
      <div className="create-pm-success" role="status"><span className="create-pm-success-icon">OK</span><div><h2>Project Manager created</h2><p>User code: <strong>{createdCode}</strong></p><p>A temporary password was sent to <strong>{email}</strong>.</p></div><button type="button" onClick={() => navigate('/users/project-managers')}>Done</button></div>
    ) : (
      <form className="create-pm-form create-um-form" onSubmit={handleSubmit}>
        <div className="create-um-form-heading"><button type="button" className="create-um-back-arrow" aria-label="Go back" title="Go back" onClick={() => navigate(-1)}><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="m15 18-6-6 6-6M9 12h12"/></svg></button><div><h2>Add Project Manager</h2><span>Role: Project Manager</span></div></div>
        <div className="create-um-columns">
          <section className="create-um-details"><h3>Personal details</h3>
            <label>Full Name<input required maxLength={160} value={fullName} onChange={(event) => setFullName(event.target.value)} placeholder="Enter full name" /></label>
            <label>Email<input required type="email" maxLength={254} autoComplete="email" value={email} onChange={(event) => setEmail(event.target.value)} placeholder="name@example.com" /></label>
            <label>Role<input value="Project Manager" readOnly /></label>
            <div className="create-pm-two-columns"><label>Gender<select value={gender} onChange={(event) => setGender(event.target.value)}><option value="">Select gender</option><option value="male">Male</option><option value="female">Female</option><option value="other">Other</option></select></label><label>Mobile Number<input type="tel" maxLength={32} value={mobileNumber} onChange={(event) => setMobileNumber(event.target.value)} placeholder="Enter mobile number" /></label></div>
            <label>Full Address<textarea maxLength={2000} rows={3} value={fullAddress} onChange={(event) => setFullAddress(event.target.value)} placeholder="Enter full address" /></label>
          </section>
          <section className="create-um-documents"><h3>Documents</h3><p>Click to choose a file or drag it here. PDF, JPG, or PNG; up to 500 KB each.</p>
            {([['aadhaar', 'Aadhaar card'], ['pan', 'PAN card'], ['other', 'Other documents']] as const).map(([documentType, label]) => <label key={documentType} className={`create-um-dropzone${draggingDocument === documentType ? ' is-dragging' : ''}`} onDragOver={(event) => { event.preventDefault(); setDraggingDocument(documentType); }} onDragLeave={() => setDraggingDocument(null)} onDrop={(event) => handleDocumentDrop(event, documentType)}><span className="create-um-upload-icon"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M12 16V4m-5 5 5-5 5 5M4 16v4h16v-4"/></svg></span><span className="create-um-drop-copy"><b>{label}</b><small>{documents.some((document) => document.document_type === documentType) ? documents.filter((document) => document.document_type === documentType).map((document) => document.file_name).join(', ') : 'Click or drag file here'}</small></span><input type="file" accept="application/pdf,image/jpeg,image/png" multiple={documentType === 'other'} onChange={(event) => { void addDocuments(documentType, event.currentTarget.files); event.currentTarget.value = ''; }} /></label>)}
            {documents.length > 0 && <ul className="create-um-document-list">{documents.map((document) => <li key={`${document.document_type}-${document.file_name}`}><span><b>{document.document_type === 'aadhaar' ? 'Aadhaar' : document.document_type === 'pan' ? 'PAN' : 'Other'}</b><small>{document.file_name}</small></span><button type="button" aria-label={`Remove ${document.file_name}`} onClick={() => removeDocument(document.file_name, document.document_type)}>Remove</button></li>)}</ul>}
          </section>
        </div>
        {error && <p className="create-pm-error" role="alert">{error}</p>}
        <div className="create-pm-actions"><button type="button" className="create-pm-cancel" onClick={() => navigate('/users/project-managers')}>Cancel</button><button type="submit" disabled={busy}>{busy ? 'Creating...' : 'Create Project Manager'}</button></div>
      </form>
    )}
  </section>;
}







