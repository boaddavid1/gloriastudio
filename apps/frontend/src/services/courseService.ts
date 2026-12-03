import { Course } from '../types/course';
import {
  CourseFilterQuery,
  Category,
  CreateCourseRequest,
  UpdateCourseRequest,
  CreateModuleRequest,
  UpdateModuleRequest,
} from '@elearning/shared';
import { apiClient } from './apiClient';
import { queryCourses, getCourseById as getMockCourseById } from '../data/mockCourses';

export interface CourseListResult {
  courses: Course[];
  source: 'api' | 'fallback_fixture';
}

export class CourseService {
  /**
   * Retrieves course categories from MySQL.
   */
  public static async getCategories(): Promise<Category[]> {
    try {
      const categories = await apiClient<Category[]>('/courses/categories');
      if (Array.isArray(categories)) {
        return categories;
      }
    } catch {
      // Degraded fallback
    }
    return [
      { id: 'cat-swe', name: 'Software Engineering', slug: 'software-engineering', displayOrder: 1 },
      { id: 'cat-ai', name: 'Applied AI & Data', slug: 'applied-ai-data', displayOrder: 2 },
      { id: 'cat-media', name: 'Media & Production', slug: 'media-production', displayOrder: 3 },
      { id: 'cat-cloud', name: 'Cloud & Security', slug: 'cloud-security', displayOrder: 4 },
    ];
  }

  /**
   * Retrieves course catalogue with graceful resilience.
   */
  public static async getCourses(filters: CourseFilterQuery = {}): Promise<CourseListResult> {
    try {
      const params = new URLSearchParams();
      if (filters?.search) params.set('search', filters.search);
      if (filters?.category && (filters.category as string) !== 'All') params.set('category', filters.category);
      if (filters?.level && (filters.level as string) !== 'All') params.set('level', filters.level);
      if (filters?.status && (filters.status as string) !== 'all') params.set('status', filters.status);
      if (filters?.page) params.set('page', String(filters.page));
      if (filters?.limit) params.set('limit', String(filters.limit));

      const qs = params.toString() ? `?${params.toString()}` : '';
      const data = await apiClient<any[]>(`/courses${qs}`);

      if (Array.isArray(data)) {
        const mappedCourses: Course[] = data.map((c: any) => ({
          ...c,
          id: c.id,
          title: c.title,
          code: c.code || 'CRS',
          tagline: c.tagline || '',
          category: c.category || 'Software Engineering',
          level: c.level || 'Beginner',
          durationHours: Number(c.durationHours || 20),
          totalModules: Number(c.totalModules || (c.modules ? c.modules.length : 0)),
          rating: Number(c.rating ?? 5.0),
          reviewCount: Number(c.reviewCount ?? 0),
          enrolledCount: Number(c.enrolledCount ?? 0),
          instructor: typeof c.instructor === 'object' && c.instructor?.name
            ? c.instructor
            : {
                name: c.instructorName || (typeof c.instructor === 'string' ? c.instructor : 'Faculty Instructor'),
                title: c.instructorTitle || 'Course Instructor',
                organization: c.instructorOrg || 'Vanguard Studio',
                verified: true,
              },
          instructorName: c.instructorName || (typeof c.instructor === 'object' ? c.instructor?.name : c.instructor) || 'Faculty Instructor',
          modules: Array.isArray(c.modules) ? c.modules : [],
          status: c.status || 'published',
          thumbnailUrl: c.thumbnailUrl || c.thumbnail_url || undefined,
        }));
        return { courses: mappedCourses, source: 'api' };
      }
    } catch (err) {
      console.warn('API courses query degraded, falling back to local curriculum fixtures:', err);
    }

    const fallback = queryCourses({
      searchQuery: filters?.search,
      category: filters?.category,
      level: filters?.level,
    });

    return { courses: fallback, source: 'fallback_fixture' };
  }

  /**
   * Retrieves course details with full module and lesson syllabus.
   */
  public static async getCourse(courseId: string): Promise<Course> {
    try {
      const course = await apiClient<Course>(`/courses/${courseId}`);
      if (course && course.id) {
        return course;
      }
    } catch (err) {
      console.warn('Live course fetch degraded, using local fixture for ID:', courseId, err);
    }

    const fallback = getMockCourseById(courseId);
    if (!fallback) {
      throw new Error(`Course with identifier '${courseId}' was not found`);
    }
    return fallback;
  }

  public static async getCourseById(courseId: string): Promise<Course> {
    return this.getCourse(courseId);
  }

  /**
   * Enrolls authenticated user in free course.
   */
  public static async enroll(courseId: string): Promise<{ success: boolean; alreadyEnrolled: boolean }> {
    return apiClient<{ success: boolean; alreadyEnrolled: boolean }>('/enrollments', {
      method: 'POST',
      body: JSON.stringify({ courseId }),
    });
  }

  /**
   * Creates a new course in the catalogue.
   */
  public static async createCourse(payload: CreateCourseRequest): Promise<Course> {
    return apiClient<Course>('/courses', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  }

  /**
   * Updates an existing course.
   */
  public static async updateCourse(courseId: string, payload: UpdateCourseRequest): Promise<Course> {
    return apiClient<Course>(`/courses/${courseId}`, {
      method: 'PATCH',
      body: JSON.stringify(payload),
    });
  }

  /**
   * Deletes a course from the platform (Instructors/Admins).
   */
  public static async deleteCourse(courseId: string): Promise<{ success: boolean; id: string }> {
    return apiClient<{ success: boolean; id: string }>(`/courses/${courseId}`, {
      method: 'DELETE',
    });
  }

  /**
   * Adds a syllabus module with video and/or document (PDF/Word).
   */
  public static async addModule(courseId: string, payload: CreateModuleRequest): Promise<Course> {
    return apiClient<Course>(`/courses/${courseId}/modules`, {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  }

  /**
   * Updates an existing module in a course.
   */
  public static async updateModule(
    courseId: string,
    moduleId: string,
    payload: UpdateModuleRequest
  ): Promise<Course> {
    return apiClient<Course>(`/courses/${courseId}/modules/${moduleId}`, {
      method: 'PATCH',
      body: JSON.stringify(payload),
    });
  }

  /**
   * Deletes a module from a course.
   */
  public static async deleteModule(
    courseId: string,
    moduleId: string
  ): Promise<{ success: boolean; courseId: string; moduleId: string }> {
    return apiClient<{ success: boolean; courseId: string; moduleId: string }>(
      `/courses/${courseId}/modules/${moduleId}`,
      {
        method: 'DELETE',
      }
    );
  }

  /**
   * Compresses oversized raster images (> 1.5MB) client-side so uploads always stay
   * fast and well under serverless request payload limits.
   */
  private static async prepareImageDataUrl(file: File): Promise<{ filename: string; dataUrl: string; mimeType: string }> {
    const readRaw = () =>
      new Promise<string>((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => resolve(reader.result as string);
        reader.onerror = (err) => reject(err);
        reader.readAsDataURL(file);
      });

    const rawDataUrl = await readRaw();
    const isCompressibleImage =
      typeof document !== 'undefined' &&
      ['image/png', 'image/jpeg', 'image/jpg', 'image/webp'].includes(file.type.toLowerCase()) &&
      file.size > 1.5 * 1024 * 1024;

    if (!isCompressibleImage) {
      return { filename: file.name, dataUrl: rawDataUrl, mimeType: file.type };
    }

    try {
      const compressed = await new Promise<{ dataUrl: string; mimeType: string; ext: string }>((resolve, reject) => {
        const img = new Image();
        img.onload = () => {
          const maxDim = 1600;
          let { width, height } = img;
          if (width > maxDim || height > maxDim) {
            if (width >= height) {
              height = Math.round((height * maxDim) / width);
              width = maxDim;
            } else {
              width = Math.round((width * maxDim) / height);
              height = maxDim;
            }
          }
          const canvas = document.createElement('canvas');
          canvas.width = width;
          canvas.height = height;
          const ctx = canvas.getContext('2d');
          if (!ctx) return reject(new Error('Canvas context unavailable'));
          ctx.drawImage(img, 0, 0, width, height);
          const outMime = 'image/jpeg';
          const outUrl = canvas.toDataURL(outMime, 0.85);
          resolve({ dataUrl: outUrl, mimeType: outMime, ext: '.jpg' });
        };
        img.onerror = () => reject(new Error('Image decode failed'));
        img.src = rawDataUrl;
      });
      const base = file.name.replace(/\.[^.]+$/, '') || 'banner';
      return {
        filename: `${base}${compressed.ext}`,
        dataUrl: compressed.dataUrl,
        mimeType: compressed.mimeType,
      };
    } catch {
      return { filename: file.name, dataUrl: rawDataUrl, mimeType: file.type };
    }
  }

  /**
   * Uploads an image, video, or Word/PDF document.
   */
  public static async uploadMediaFile(
    file: File
  ): Promise<{ id?: number; url: string; filename: string; originalName: string; sizeBytes: number; mimeType: string }> {
    const isImage = file.type.startsWith('image/');
    if (isImage) {
      const prepared = await this.prepareImageDataUrl(file);
      return apiClient<{
        id?: number;
        url: string;
        filename: string;
        originalName: string;
        sizeBytes: number;
        mimeType: string;
      }>('/upload', {
        method: 'POST',
        body: JSON.stringify({
          filename: prepared.filename,
          fileBase64: prepared.dataUrl,
          mimeType: prepared.mimeType,
        }),
      });
    }

    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = async () => {
        try {
          const fileBase64 = reader.result as string;
          const res = await apiClient<{
            id?: number;
            url: string;
            filename: string;
            originalName: string;
            sizeBytes: number;
            mimeType: string;
          }>('/upload', {
            method: 'POST',
            body: JSON.stringify({
              filename: file.name,
              fileBase64,
              mimeType: file.type,
            }),
          });
          resolve(res);
        } catch (err) {
          reject(err);
        }
      };
      reader.onerror = (error) => reject(error);
      reader.readAsDataURL(file);
    });
  }

  /**
   * Transcribes an uploaded video lecture into structured study notes and WebVTT captions.
   */
  public static async transcribeVideo(payload: {
    videoUrl?: string | null;
    uploadId?: number;
    title?: string;
    description?: string;
    moduleId?: string;
    courseId?: string;
  }): Promise<{
    transcript: string;
    summary: string;
    keyTakeaways: string[];
    notesMarkdown: string;
    vttContent: string;
    wordCount: number;
    provider: string;
  }> {
    return apiClient('/ai/transcribe-video', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  }

  /**
   * Extracts readable study content from an uploaded Word/PDF/Text module material.
   */
  public static async extractDocument(payload: {
    documentUrl?: string | null;
    documentName?: string | null;
    uploadId?: number;
    title?: string;
  }): Promise<{ contentMarkdown: string; wordCount: number }> {
    return apiClient('/ai/extract-document', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  }

  /**
   * Prompts Gemini AI to generate 5-10 questions for normal modules, or 20 questions for the final course module.
   */
  public static async generateModuleQuiz(
    courseId: string,
    moduleId: string,
    options?: { isFinalModule?: boolean; questionCount?: number; topicContext?: string }
  ): Promise<any> {
    return apiClient<any>(`/courses/${courseId}/modules/${moduleId}/generate-quiz`, {
      method: 'POST',
      body: JSON.stringify(options || {}),
    });
  }

  /**
   * Retrieves list of uploaded media files.
   */
  public static async getMediaUploads(params?: {
    category?: 'video' | 'document' | 'image' | 'other';
    page?: number;
    limit?: number;
  }): Promise<{ items: any[]; total: number; page: number; limit: number; totalPages: number }> {
    const searchParams = new URLSearchParams();
    if (params?.category) searchParams.set('category', params.category);
    if (params?.page) searchParams.set('page', params.page.toString());
    if (params?.limit) searchParams.set('limit', params.limit.toString());
    const query = searchParams.toString();
    return apiClient<{ items: any[]; total: number; page: number; limit: number; totalPages: number }>(
      `/upload${query ? `?${query}` : ''}`
    );
  }

  /**
   * Deletes an uploaded media file.
   */
  public static async deleteMediaUpload(id: number): Promise<{ id: number }> {
    return apiClient<{ id: number }>(`/upload/${id}`, {
      method: 'DELETE',
    });
  }
}
