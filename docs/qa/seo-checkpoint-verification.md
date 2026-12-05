# Checkpointed SEO verification

The previous PR315 release rolled back. Its 318 PASS observations are historical evidence, not current production acceptance. The 18 exact failures are stored in the diagnostic manifest. Do not redeploy to retry that report.

The existing monitor discovers and validates the entire original sitemap manifest. Within an unchanged audit invocation, checkpoint each page result, never repeat a passing page, and optionally make a single paced recovery attempt for only explicit transient Tender failures. Permanent SEO failures, quota denial and unresolved failures remain red. Discovery errors are never erased. Set GTH_SEO_RETRY_TRANSIENT=1 and GTH_SEO_CHECKPOINT_FILE to an artifact path; GTH_SEO_DEPLOYMENT_ID records the externally verified active version. The checkpoint is output evidence only; no external JSON can authorize skipping a live page. A future release controller must verify exact active version before and after the audit and use the final combined result before any LIVE GREEN claim. No application or database changes, no new paid services.

A separate failed-only protected-preview audit is appropriate before another release; a new application version or rollback invalidates old live acceptance. This patch does not declare any prior failed release successful.
