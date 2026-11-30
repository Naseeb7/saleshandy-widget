import {
  errorResponse,
  failureResponse,
  successResponse,
} from "@/lib/api-response";
import { isAuthorizedModerationRequest } from "@/lib/moderation-auth";
import { validateTestimonialStatusUpdate } from "@/lib/validators/testimonial";
import { updateTestimonialStatus } from "@/services/testimonials";

export async function PATCH(
  request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  if (!isAuthorizedModerationRequest(request)) {
    return failureResponse("Unauthorized", 401);
  }

  try {
    const { id } = await params;
    const validation = validateTestimonialStatusUpdate(await request.json());

    if (!validation.success) {
      return failureResponse(validation.error, 400);
    }

    const testimonial = await updateTestimonialStatus(id, validation.data);
    return successResponse(testimonial);
  } catch (error) {
    return errorResponse(error);
  }
}
