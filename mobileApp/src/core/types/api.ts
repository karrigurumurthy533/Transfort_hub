export interface ApiEnvelope<T> {
  data: T;
  message?: string;
}