"use client";

import { useActionState, useTransition } from "react";

/**
 * Like useActionState, but after hydration submits through onSubmit + a transition
 * so React does not reset the form fields when the server returns validation errors.
 * The server action is also passed as the form's `action`, so a submit before
 * hydration still POSTs to the server (progressive enhancement) and never leaks
 * field values into the URL.
 *
 * Usage: const [state, formProps, pending] = useFormAction(action, null); <form {...formProps}>
 */
export function useFormAction<S>(action: (prev: S | null, formData: FormData) => Promise<S>, initial: S | null) {
  const [state, dispatch, pending] = useActionState<S | null, FormData>(action, initial as Awaited<S | null>);
  const [transitionPending, startTransition] = useTransition();
  const onSubmit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const submitter = (e.nativeEvent as SubmitEvent).submitter as HTMLElement | null;
    const fd = new FormData(e.currentTarget, submitter && submitter.getAttribute("name") ? submitter : undefined);
    startTransition(() => dispatch(fd));
  };
  return [state, { action: dispatch, onSubmit }, pending || transitionPending] as const;
}
