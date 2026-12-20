"use client";
import { useEffect, useState } from "react";
import { supabase } from "@/lib/supabase";
import { BUDGET_CHOICES } from "@/lib/real-estate/buyer-leads";
import {
  csvCell,
  csvFields,
  stages,
  billing,
  type Lead,
  type Plan,
} from "@/lib/admin/property-revenue";
import ClaimReview from "@/app/real-estate/claims-review/page";
import LoginModal from "@/components/real-estate/auth/LoginModal";
const field =
  "rounded-xl border border-[var(--border)] bg-[var(--card)] p-3 text-[var(--text)] min-w-0 max-w-full";
const tabs = ["leads", "plans", "approvals"] as const;
type Batch = { rows: (Lead | Plan)[]; more: boolean };
async function request(
  token: string,
  params: string,
  update?: object,
): Promise<Batch> {
  const response = await fetch("/api/admin/property-revenue?" + params, {
    method: update ? "PATCH" : "GET",
    headers: {
      Authorization: "Bearer " + token,
      "Content-Type": "application/json",
    },
    body: update ? JSON.stringify(update) : undefined,
    cache: "no-store",
  });
  if (!response.ok)
    throw Error(
      "Unable to load or update records. Check access, filters and payment status.",
    );
  return response.json();
}
export default function PropertyRevenue() {
  const [token, setToken] = useState(""),
    [login, setLogin] = useState(false);
  useEffect(() => {
    const { data } = supabase.auth.onAuthStateChange((_, session) =>
      setToken(
        session?.user.app_metadata?.role === "admin"
          ? session.access_token
          : "",
      ),
    );
    return () => data.subscription.unsubscribe();
  }, []);
  if (!token)
    return (
      <>
        <button className="gth-btn" onClick={() => setLogin(true)}>
          Sign in to manage Real Estate
        </button>
        {login && <LoginModal onClose={() => setLogin(false)} />}
      </>
    );
  return <Desk key={token} token={token} />;
}
function Desk({ token }: { token: string }) {
  const [kind, choose] = useState<(typeof tabs)[number]>("leads"),
    [page, move] = useState(0),
    [filters, filter] = useState("");
  const [batch, setBatch] = useState<Batch>(),
    [notice, show] = useState(""),
    [busy, lock] = useState(false),
    [revision, reload] = useState(0);
  const params = "kind=" + kind + "&" + filters;
  useEffect(() => {
    let active = true;
    setBatch(undefined);
    show("");
    if (kind !== "approvals")
      request(token, params + "&page=" + page)
        .then((data) => {
          if (active) setBatch(data);
        })
        .catch(() => {
          if (active)
            show(
              "Records unavailable. Check filters and administrator access.",
            );
        });
    return () => {
      active = false;
    };
  }, [token, params, page, revision, kind]);
  async function run(action: () => Promise<void>) {
    lock(true);
    show("");
    try {
      await action();
    } catch {
      show(
        "Could not complete this action. Refresh and check the current record or payment details.",
      );
    } finally {
      lock(false);
    }
  }
  function save(values: object) {
    void run(async () => {
      await request(token, "", { kind, ...values });
      reload((n) => n + 1);
    });
  }
  async function download() {
    const lines = [csvFields.join(",")];
    const seen = new Set();
    for (let n = 0; ; n++) {
      const result = await request(token, params + "&page=" + n);
      for (const row of result.rows as Lead[]) {
        if (!seen.has(row.id))
          lines.push(csvFields.map((key) => csvCell(row[key])).join(","));
        seen.add(row.id);
      }
      if (!result.more) break;
    }
    const link = document.createElement("a");
    link.href = URL.createObjectURL(
      new Blob(["\uFEFF" + lines.join("\r\n")], {
        type: "text/csv;charset=utf-8",
      }),
    );
    link.download = "buyer-requirements.csv";
    link.click();
    setTimeout(() => URL.revokeObjectURL(link.href), 1000);
  }
  return (
    <section className="space-y-4 text-[var(--text)]">
      <h2 className="text-xl font-semibold">Real Estate</h2>
      <nav className="flex flex-wrap gap-2">
        {tabs.map((t) => (
          <button
            key={t}
            disabled={busy}
            aria-pressed={kind === t}
            className={kind === t ? "gth-btn gth-btn-gold" : "gth-btn"}
            onClick={() => {
              choose(t);
              filter("");
              move(0);
              setBatch(undefined);
              reload((n) => n + 1);
            }}
          >
            {t}
          </button>
        ))}
      </nav>
      {kind === "approvals" ? (
        <ClaimReview />
      ) : (
        <>
          <form
            key={kind}
            className="flex flex-wrap gap-2"
            onSubmit={(e) => {
              e.preventDefault();
              filter(
                new URLSearchParams(
                  new FormData(e.currentTarget) as unknown as Record<
                    string,
                    string
                  >,
                ).toString(),
              );
              move(0);
              reload((n) => n + 1);
            }}
          >
            {kind === "leads" ? (
              <>
                <input
                  className={field}
                  name="district"
                  aria-label="District"
                  placeholder="District"
                  minLength={2}
                  maxLength={80}
                />
                <select
                  className={field}
                  name="budget_band"
                  aria-label="Budget"
                >
                  <option value="">All budgets</option>
                  {BUDGET_CHOICES.map((b) => (
                    <option key={b}>{b}</option>
                  ))}
                </select>
                <select className={field} name="status" aria-label="Status">
                  <option value="">All stages</option>
                  {stages.map((b) => (
                    <option key={b}>{b}</option>
                  ))}
                </select>
              </>
            ) : (
              <label>
                <input name="active" value="1" type="checkbox" /> Active plans
                only
              </label>
            )}
            <button disabled={busy} className="gth-btn">
              Apply filters
            </button>
            {kind === "leads" && (
              <button
                type="button"
                disabled={busy || !batch?.rows.length}
                className="gth-btn"
                onClick={() => void run(download)}
              >
                Export filtered CSV
              </button>
            )}
          </form>
          {batch && !batch.rows.length && <p>No matching records.</p>}
          {batch?.rows.map((row) => (
            <article
              className="gth-glass rounded-xl p-4 space-y-2 break-words"
              key={row.id}
            >
              {"phone" in row ? (
                <>
                  <h3 className="font-semibold">
                    {row.full_name} · {row.project_name} {row.rera_id}
                  </h3>
                  <p>
                    {[
                      row.district,
                      row.locality,
                      row.preferred_unit,
                      row.budget_range,
                      row.buying_timeline,
                      row.intent_type,
                    ]
                      .filter(Boolean)
                      .join(" · ")}
                  </p>
                  <p>
                    {row.phone} {row.email}
                  </p>
                  <select
                    disabled={busy}
                    className={field}
                    aria-label="Lead status"
                    value={row.status || ""}
                    onChange={(e) =>
                      save({
                        id: Number(row.id),
                        expected: row.status,
                        status: e.target.value,
                      })
                    }
                  >
                    {Array.from(new Set([...stages, row.status])).map((s) => (
                      <option key={s}>{s}</option>
                    ))}
                  </select>
                </>
              ) : (
                <form
                  className="flex flex-wrap gap-3 items-center"
                  key={JSON.stringify(row)}
                  onSubmit={(e) => {
                    e.preventDefault();
                    const data = new FormData(e.currentTarget);
                    save({
                      id: row.id,
                      ...Object.fromEntries(data),
                      project_verified: data.has("project_verified"),
                    });
                  }}
                >
                  <h3 className="w-full font-semibold">
                    {row.legal_name} · {row.rera_reference} · {row.plan_tier}
                  </h3>
                  <input
                    className={field}
                    aria-label="Invoice reference"
                    placeholder="Invoice reference"
                    name="invoice_reference"
                    maxLength={80}
                    defaultValue={row.invoice_reference || ""}
                  />
                  <select
                    className={field}
                    name="billing_status"
                    aria-label="Billing"
                    defaultValue={row.billing_status}
                  >
                    {billing.map((b) => (
                      <option
                        disabled={
                          row.billing_status === "pending" && b === "active"
                        }
                        key={b}
                      >
                        {b}
                      </option>
                    ))}
                  </select>
                  {row.plan_tier !== "broker_lead_pack" && (
                    <label>
                      <input
                        name="project_verified"
                        type="checkbox"
                        defaultChecked={row.project_verified}
                      />{" "}
                      Verified
                    </label>
                  )}
                  {row.plan_tier === "micro_market_spotlight" && (
                    <label>
                      Featured through (IST){" "}
                      <input
                        className={field}
                        name="featured_until"
                        type="date"
                        defaultValue={row.featured_until?.slice(0, 10) || ""}
                      />
                    </label>
                  )}
                  <button disabled={busy} className="gth-btn">
                    Save plan
                  </button>
                </form>
              )}
            </article>
          ))}
          <button
            className="gth-btn"
            disabled={busy || !page}
            onClick={() => move(page - 1)}
          >
            Previous
          </button>{" "}
          {page + 1}{" "}
          <button
            className="gth-btn"
            disabled={busy || !batch?.more}
            onClick={() => move(page + 1)}
          >
            Next
          </button>
        </>
      )}
      <p role="status">{notice || (busy ? "Working…" : "")}</p>
    </section>
  );
}
