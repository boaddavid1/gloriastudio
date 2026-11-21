import { apiClient } from './apiClient';
import { ApiSuccessResponse, Certificate, PublicCertificateVerification } from '@elearning/shared';

export const certificateService = {
  /**
   * Claim a certificate for a completed course.
   * Server validates 100% lesson completion and passing all quizzes.
   */
  async claimCertificate(courseId: string): Promise<Certificate> {
    const res = await apiClient<ApiSuccessResponse<Certificate>>('/certificates/claim', {
      method: 'POST',
      body: JSON.stringify({ courseId }),
    });
    return res.data;
  },

  /**
   * Fetch all certificates earned by the authenticated student.
   */
  async getMyCertificates(): Promise<Certificate[]> {
    const res = await apiClient<ApiSuccessResponse<Certificate[]>>('/certificates/my', {
      method: 'GET',
    });
    return res.data;
  },

  /**
   * Fetch a specific certificate by its identifier.
   */
  async getCertificateById(id: string | number): Promise<Certificate> {
    const res = await apiClient<ApiSuccessResponse<Certificate>>(`/certificates/${id}`, {
      method: 'GET',
    });
    return res.data;
  },

  /**
   * Public verification endpoint (no authentication required).
   * Verifies authenticity of a certificate verification code.
   */
  async verifyCertificate(code: string): Promise<PublicCertificateVerification> {
    const sanitizedCode = encodeURIComponent(code.trim());
    const res = await apiClient<ApiSuccessResponse<PublicCertificateVerification>>(
      `/certificates/verify/${sanitizedCode}`,
      {
        method: 'GET',
      }
    );
    return res.data;
  },
};

