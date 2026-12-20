"use client";
import { useEffect, useState } from "react";
import { supabase } from "@/lib/supabase";
type Result = {
  more: boolean;
  rows: {
    full_name: string;
    phone: string;
    preferred_unit: string;
    budget_range: string;
    buying_timeline: string;
  }[];
};
export default function ProjectCallbacks({ claim }: { claim: string }) {
  const [page, move] = useState(0),
    [result, show] = useState<Result>(),
    [error, fail] = useState(false);
  useEffect(() => {
    const controller = new AbortController();
    show(undefined);
    fail(false);
    const { data } = supabase.auth.onAuthStateChange((event) => {
      if (event === "SIGNED_OUT") {
        controller.abort();
        show(undefined);
      }
    });
    async function load() {
      const session = (await supabase.auth.getSession()).data.session;
      if (!session) return;
      const response = await fetch(
        "/api/property-claims/callbacks?claim=" +
          encodeURIComponent(claim) +
          "&page=" +
          page,
        {
          cache: "no-store",
          signal: controller.signal,
          headers: { Authorization: "Bearer " + session.access_token },
        },
      );
      if (!response.ok) throw Error();
      const batch = await response.json();
      if (!controller.signal.aborted) show(batch);
    }
    load().catch(() => {
      if (!controller.signal.aborted) fail(true);
    });
    return () => {
      controller.abort();
      data.subscription.unsubscribe();
    };
  }, [claim, page]);
  if (error) return <p role="alert">Callbacks unavailable.</p>;
  if (!result || (!page && !result.rows.length)) return null;
  return (
    <section className="gth-glass rounded-xl p-5 mt-4">
      <h2 className="text-xl font-semibold">Requested callbacks</h2>
      <p>Use these details only to respond to this project enquiry.</p>
      {result.rows.map((row, i) => (
        <p className="my-3" key={i}>
          {row.full_name} · {row.preferred_unit} · {row.budget_range} ·{" "}
          {row.buying_timeline}{" "}
          <a className="gth-btn" href={"tel:+91" + row.phone}>
            Call {row.phone}
          </a>
        </p>
      ))}
      {page > 0 && (
        <button className="gth-btn" onClick={() => move(page - 1)}>
          Previous
        </button>
      )}
      {result.more && (
        <button className="gth-btn" onClick={() => move(page + 1)}>
          Next
        </button>
      )}
    </section>
  );
}
