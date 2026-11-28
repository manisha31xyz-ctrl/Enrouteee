import apiClient from './apiClient';
import { ENDPOINTS } from './endpoints';

/**
 * Driver verification API service (documents, licence profile, submission).
 * Requires DRIVER / BOTH role on the backend.
 */
export const driverService = {
  /**
   * Get the authenticated driver's verification profile.
   * @returns {Promise<{ userId, licenseNumber, licenseExpiry, verificationStatus, trusted, rejectionReason }>}
   */
  async getMyProfile() {
    // TODO [SPRING BOOT]: Get or create driver verification profile | GET /api/drivers/me | response: DriverProfileDto
    const response = await apiClient.get(ENDPOINTS.DRIVERS.ME);
    return response.data;
  },

  /**
   * Update the authenticated driver's licence information.
   * @param {{ licenseNumber?: string, licenseExpiry?: string }} payload
   * @returns {Promise<{ userId, licenseNumber, licenseExpiry, verificationStatus, trusted, rejectionReason }>}
   */
  async updateMyProfile(payload) {
    // TODO [SPRING BOOT]: Update licence info | PUT /api/drivers/me | request: { licenseNumber, licenseExpiry } | response: DriverProfileDto
    const response = await apiClient.put(ENDPOINTS.DRIVERS.ME, payload);
    return response.data;
  },

  /**
   * List the authenticated driver's uploaded documents.
   * @returns {Promise<Array<{ id, docType, contentType, createdAt }>>}
   */
  async getMyDocuments() {
    // TODO [SPRING BOOT]: List driver documents | GET /api/drivers/me/documents | response: List<DriverDocumentDto>
    const response = await apiClient.get(ENDPOINTS.DRIVERS.DOCUMENTS);
    return Array.isArray(response.data) ? response.data : [];
  },

  /**
   * Upload a verification document (image or PDF).
   * @param {File} file
   * @param {string} docType
   * @returns {Promise<{ id, docType, contentType, createdAt }>}
   */
  async uploadDocument(file, docType) {
    // TODO [SPRING BOOT]: Upload verification document | POST /api/drivers/me/documents | request: multipart(file, docType) | response: DriverDocumentDto
    const formData = new FormData();
    formData.append('file', file);
    formData.append('docType', docType);
    const response = await apiClient.post(ENDPOINTS.DRIVERS.DOCUMENTS, formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
    });
    return response.data;
  },

  /**
   * Submit documents for admin verification.
   * @returns {Promise<{ userId, verificationStatus, trusted, rejectionReason }>}
   */
  async submitForReview() {
    // TODO [SPRING BOOT]: Submit for review | POST /api/drivers/me/submit | response: DriverProfileDto
    const response = await apiClient.post(ENDPOINTS.DRIVERS.SUBMIT);
    return response.data;
  },

  /**
   * Get the authenticated driver's verification history.
   * @returns {Promise<Array<{ id, status, note, actorId, createdAt }>>}
   */
  async getMyHistory() {
    // TODO [SPRING BOOT]: Verification history | GET /api/drivers/me/history | response: List<VerificationHistoryDto>
    const response = await apiClient.get(ENDPOINTS.DRIVERS.HISTORY);
    return Array.isArray(response.data) ? response.data : [];
  },
};
