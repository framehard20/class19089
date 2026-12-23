"use client";

import { useActionState } from "react";
import { startLessons } from "@/app/clases/empezar/actions";

export function StartLessonsForm({ slug, waiver }: { slug: string; waiver: string }) {
  const [state, action, pending] = useActionState(startLessons, {});
  return (
    <form action={action} className="account-form" noValidate>
      <input type="hidden" name="clase" value={slug} />
      <label className="consent">
        <input type="checkbox" name="waives" />
        <span>{waiver}</span>
      </label>
      <button className="button wide" type="submit" disabled={pending}>
        {pending ? "Un momento…" : "Empezar la clase y perder el reembolso"}
      </button>
      <p role="status" className="form-message error">
        {state.error}
      </p>
    </form>
  );
}
