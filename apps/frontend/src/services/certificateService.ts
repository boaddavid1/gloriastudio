import { apiClient, unwrapApiData } from './apiClient';
import { ApiSuccessResponse, Certificate, PublicCertificateVerification } from '@elearning/shared';

export const certificateService = {
  /**
   * Claim a certificate for a completed course.
   * Server validates 100% lesson completion and passing all quizzes.
   */
  async claimCertificate(courseId: string): Promise<Certificate> {
    const res = await apiClient<Certificate | ApiSuccessResponse<Certificate>>('/certificates/claim', {
      method: 'POST',
      body: JSON.stringify({ courseId }),
    });
    return unwrapApiData(res);
  },

  /**
   * Fetch all certificates earned by the authenticated student.
   */
  async getMyCertificates(): Promise<Certificate[]> {
    const res = await apiClient<Certificate[] | ApiSuccessResponse<Certificate[]>>('/certificates/my', {
      method: 'GET',
    });
    const list = unwrapApiData(res);
    return Array.isArray(list) ? list : [];
  },

  /**
   * Fetch a specific certificate by its identifier.
   */
  async getCertificateById(id: string | number): Promise<Certificate> {
    const res = await apiClient<Certificate | ApiSuccessResponse<Certificate>>(`/certificates/${id}`, {
      method: 'GET',
    });
    return unwrapApiData(res);
  },

  /**
   * Public verification endpoint (no authentication required).
   * Verifies authenticity of a certificate verification code.
   */
  async verifyCertificate(code: string): Promise<PublicCertificateVerification> {
    const sanitizedCode = encodeURIComponent(code.trim());
    const res = await apiClient<PublicCertificateVerification | ApiSuccessResponse<PublicCertificateVerification>>(
      `/certificates/verify/${sanitizedCode}`,
      {
        method: 'GET',
      }
    );
    return unwrapApiData(res);
  },
};

