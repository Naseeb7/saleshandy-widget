import {
  errorResponse,
  failureResponse,
  isAuthorizedModerationRequest,
  successResponse,
} from "@/lib/api-response";
import { getPendingTestimonials } from "@/services/testimonials";

export async function GET(request: Request) {
  if (!isAuthorizedModerationRequest(request)) {
    return failureResponse("Unauthorized", 401);
  }

  try {
    const testimonials = await getPendingTestimonials();
    return successResponse(testimonials);
  } catch (error) {
    return errorResponse(error);
  }
}
