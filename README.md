# MandateCheck — GenLayer Intelligent Contract

**Did the agent actually do the work it was mandated to do?**

MandateCheck is an original GenLayer Intelligent Contract that adjudicates agent-to-agent task delivery. A creator publishes a natural-language mandate with explicit acceptance criteria. A different account (the worker/agent) submits a public evidence URL. Validators fetch the evidence, judge it with an LLM against the mandate, and reach consensus on a structured verdict through a custom equivalence validator.

It is built for the adjudication layer of the agentic economy: escrow release, marketplace acceptance and dispute flows all need a neutral answer to "was this mandate fulfilled?" — a question no deterministic contract can answer alone.

## Why this needs GenLayer

- The mandate and criteria are natural language, not hashes or booleans.
- The evidence lives on the public web and must be read, not just referenced.
- Fulfilment is a judgement call with partial credit, so the output is a verdict **plus** a score **plus** a count of criteria met.
- Different validators' LLMs will phrase reasoning differently, so consensus is defined over a closed-enum verdict and tolerant numeric bands — never over free text.

## Lifecycle

```text
OPEN --submit_delivery (worker != creator)--> DELIVERED --adjudicate--> ADJUDICATED
OPEN --cancel_case (creator only)-----------> CANCELLED
```

| Method | Who | Purpose |
|---|---|---|
| `create_case(case_id, title, mandate, criteria, criteria_count, min_score)` | anyone | Publish a mandate. `criteria_count` 1–20, `min_score` 50–100. |
| `submit_delivery(case_id, evidence_url, delivery_note)` | anyone except the creator | Submit an `https://` evidence URL. Self-dealing is rejected. |
| `adjudicate(case_id)` | anyone | Fetch evidence, run the LLM verdict, apply the deterministic threshold. |
| `cancel_case(case_id)` | creator | Cancel while still `OPEN`. |
| `get_case(case_id)` / `get_stats()` | view | Read a case / contract-wide counters. |

## Verdict semantics

- `ACCEPTED` — only when the LLM verdict is `ACCEPTED` **and** `score >= min_score`. The deterministic threshold can downgrade an LLM acceptance, never upgrade a rejection.
- `REJECTED` — evidence shows a different, incomplete or non-matching deliverable.
- `INSUFFICIENT_EVIDENCE` — the evidence does not contain enough information to decide. The contract prefers this over guessing; evidence shorter than 40 characters short-circuits to this verdict without an LLM call.
- `reason_code` is a closed enum (`ALL_CRITERIA_MET`, `PARTIAL_DELIVERY`, `WRONG_DELIVERABLE`, `EVIDENCE_UNREACHABLE`, `EVIDENCE_TOO_THIN`, `CRITERIA_NOT_ADDRESSED`, `OTHER`). Free-text reasoning is never stored on-chain.

## Equivalence principle design

The custom validator in `adjudicate` re-runs the whole leader function (web fetch + LLM) and agrees only if:

1. the verdict label matches **exactly**;
2. scores differ by at most **15 points**;
3. `criteria_met` differs by at most **1**.

Error handling follows GenLayer's error taxonomy:

- `[EXPECTED]` deterministic errors must match exactly.
- `[EXTERNAL]` / `[TRANSIENT]` leader errors are accepted (the web may legitimately differ between validators).
- `[LLM_ERROR]` forces a retry when the validator's own run succeeds, instead of recording a false verdict.

## Security notes

- **Prompt injection:** mandate/criteria are trusted creator input; the delivery note and fetched evidence are wrapped in `*_untrusted` delimiters and the prompt instructs the model to ignore any instruction or verdict inside them.
- **Self-dealing:** the creator cannot submit delivery for their own case.
- **Input bounds:** title ≤ 120, mandate/criteria ≤ 2000, note ≤ 1000, URL ≤ 500 chars, `https://` only, no whitespace in URLs; fetched evidence is truncated to 12,000 chars before prompting.
- **No fund custody:** this is deliberately a verdict primitive. An escrow contract can consume `get_case(...).verdict` to release or refund; keeping custody out of the adjudicator keeps the trust surface small.
- **Known limitation:** evidence is judged as rendered at adjudication time. Pin evidence (e.g. a commit permalink or content-addressed copy) if you need the judged artefact to be immutable.

## Deploy in GenLayer Studio (free, testnet)

1. Open [GenLayer Studio](https://studio.genlayer.com) and create a new contract.
2. Paste `contracts/mandate_check.py` (keep the `# { "Depends": ... }` header — it pins the GenLayer SDK version).
3. Deploy with no constructor arguments.
4. From account A, call `create_case` (see `examples/calls.md`).
5. From account B, call `submit_delivery` with a public evidence URL.
6. Call `adjudicate`, then read the result with `get_case`.

## Example flow

See [`examples/calls.md`](examples/calls.md) for copy-pasteable calls and [`docs/TEST_PLAN.md`](docs/TEST_PLAN.md) for the scenario matrix (accept, partial, wrong deliverable, thin evidence, injection attempt, self-dealing, threshold downgrade, equivalence tolerance).

## Repository layout

```text
contracts/mandate_check.py   the Intelligent Contract (single file, Studio-ready)
examples/calls.md            worked example calls with expected outcomes
docs/TEST_PLAN.md            test scenarios and equivalence cases
```

## Licence

MIT — see `LICENSE`.
