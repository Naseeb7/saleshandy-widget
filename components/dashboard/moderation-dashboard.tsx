"use client";

import { useCallback, useRef, useState, type FormEvent } from "react";

import { DashboardList } from "@/components/dashboard/dashboard-list";
import { EmptyState } from "@/components/dashboard/empty-state";
import { Alert } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { getPendingTestimonials, moderateTestimonial } from "@/lib/api/testimonials";
import { TESTIMONIAL_STATUS } from "@/lib/constants";
import type { DashboardTestimonial } from "@/types/testimonial";

type Feedback = {
  message: string;
  variant: "danger" | "success";
};

type ModerationAction =
  | typeof TESTIMONIAL_STATUS.APPROVED
  | typeof TESTIMONIAL_STATUS.REJECTED;

const FETCH_ERROR = "We could not load pending testimonials. Please try again.";

function getErrorMessage(error: unknown, fallback: string): string {
  return error instanceof Error && error.message ? error.message : fallback;
}

function LoadingState() {
  return (
    <div
      aria-live="polite"
      className="flex items-center justify-center gap-3 py-16 text-sm text-text-secondary"
      role="status"
    >
      <span
        aria-hidden="true"
        className="size-4 animate-spin rounded-full border-2 border-default border-t-primary"
      />
      Loading pending testimonials…
    </div>
  );
}

export function ModerationDashboard() {
  const [testimonials, setTestimonials] = useState<DashboardTestimonial[]>([]);
  const [apiKey, setApiKey] = useState("");
  const [keyInput, setKeyInput] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState("");
  const [feedback, setFeedback] = useState<Feedback | null>(null);
  const [processingIds, setProcessingIds] = useState<Set<string>>(new Set());
  const processingIdsRef = useRef(new Set<string>());

  const loadTestimonials = useCallback(async () => {
    setIsLoading(true);
    setError("");

    try {
      setTestimonials(await getPendingTestimonials(apiKey));
    } catch (loadError) {
      setError(getErrorMessage(loadError, FETCH_ERROR));
    } finally {
      setIsLoading(false);
    }
  }, [apiKey]);

  async function handleLogin(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setIsLoading(true);
    setError("");

    try {
      const pending = await getPendingTestimonials(keyInput.trim());
      setApiKey(keyInput.trim());
      setTestimonials(pending);
      setKeyInput("");
    } catch (loginError) {
      setError(getErrorMessage(loginError, "Invalid moderation key."));
    } finally {
      setIsLoading(false);
    }
  }

  function handleLogout() {
    setApiKey("");
    setTestimonials([]);
    setError("");
    setFeedback(null);
  }

  async function handleModeration(id: string, status: ModerationAction) {
    if (processingIdsRef.current.has(id)) {
      return;
    }

    processingIdsRef.current.add(id);
    setProcessingIds(new Set(processingIdsRef.current));
    setFeedback(null);

    try {
      await moderateTestimonial(id, status, apiKey);
      setTestimonials((current) =>
        current.filter((testimonial) => testimonial.id !== id),
      );
      setFeedback({
        message:
          status === TESTIMONIAL_STATUS.APPROVED
            ? "Testimonial approved."
            : "Testimonial rejected.",
        variant: "success",
      });
    } catch (moderationError) {
      setFeedback({
        message: getErrorMessage(
          moderationError,
          "We could not update this testimonial. Please try again.",
        ),
        variant: "danger",
      });
    } finally {
      processingIdsRef.current.delete(id);
      setProcessingIds(new Set(processingIdsRef.current));
    }
  }

  if (isLoading) {
    return <LoadingState />;
  }

  if (!apiKey) {
    return (
      <form className="mx-auto flex w-full max-w-md flex-col gap-4" onSubmit={handleLogin}>
        <div className="flex flex-col gap-2">
          <label className="text-sm font-medium text-text-primary" htmlFor="moderation-key">
            Moderation key
          </label>
          <input
            autoComplete="current-password"
            className="h-11 rounded-lg border border-default bg-background px-3 text-sm text-text-primary outline-none focus-visible:ring-2 focus-visible:ring-primary"
            id="moderation-key"
            onChange={(event) => setKeyInput(event.target.value)}
            required
            type="password"
            value={keyInput}
          />
        </div>
        {error ? <Alert variant="danger">{error}</Alert> : null}
        <Button disabled={!keyInput.trim()} type="submit">
          Open moderation dashboard
        </Button>
      </form>
    );
  }

  if (error) {
    return (
      <div className="flex flex-col items-center gap-4 py-12">
        <Alert variant="danger">{error}</Alert>
        <div className="flex flex-wrap justify-center gap-3">
          <Button onClick={() => void loadTestimonials()} type="button" variant="secondary">
            Retry
          </Button>
          <Button onClick={handleLogout} type="button" variant="ghost">
            Sign out
          </Button>
        </div>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-6">
      <div className="flex justify-end">
        <Button onClick={handleLogout} type="button" variant="ghost">
          Sign out
        </Button>
      </div>
      {feedback ? <Alert variant={feedback.variant}>{feedback.message}</Alert> : null}
      {testimonials.length > 0 ? (
        <DashboardList
          onModerate={handleModeration}
          processingIds={processingIds}
          testimonials={testimonials}
        />
      ) : (
        <EmptyState />
      )}
    </div>
  );
}
