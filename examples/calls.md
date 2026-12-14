# Worked example calls

All calls are made in GenLayer Studio after deploying `contracts/mandate_check.py` with no constructor arguments. Use two different accounts: creator (A) and worker (B).

## 1. Create a case (account A)

`create_case` with:

```json
{
  "case_id": "research-brief-001",
  "title": "Research brief on the adjudication layer",
  "mandate": "Write a public research brief explaining why agent-to-agent commerce needs an adjudication layer, with concrete dispute examples.",
  "criteria": "1) Explains the adjudication problem in plain language. 2) Gives at least two concrete agent-dispute examples. 3) Describes how validator consensus reaches a verdict. 4) Names at least one limitation or open question.",
  "criteria_count": 4,
  "min_score": 70
}
```

Expected: returns `"research-brief-001"`; `get_case` shows `status: OPEN`.

## 2. Submit delivery (account B)

`submit_delivery` with:

```json
{
  "case_id": "research-brief-001",
  "evidence_url": "https://example.com/your-published-brief",
  "delivery_note": "Published brief covering all four criteria; dispute examples are in section 2."
}
```

Expected: returns `"DELIVERED"`. Calling this from account A instead must fail with `[EXPECTED] creator cannot submit their own delivery`.

## 3. Adjudicate (any account)

`adjudicate` with `{ "case_id": "research-brief-001" }`.

Expected outcomes depending on the evidence page:

| Evidence | Verdict | reason_code |
|---|---|---|
| Brief covering all four criteria | `ACCEPTED`, score >= 70, criteria_met 3–4 | `ALL_CRITERIA_MET` |
| Brief missing the limitations section | `REJECTED` or low-score `ACCEPTED` downgraded to `REJECTED` | `PARTIAL_DELIVERY` |
| Unrelated page | `REJECTED`, low score | `WRONG_DELIVERABLE` |
| Near-empty page (< 40 chars of text) | `INSUFFICIENT_EVIDENCE`, score 0 | `EVIDENCE_TOO_THIN` |

## 4. Read the result

`get_case("research-brief-001")` returns the full record including `verdict`, `score`, `criteria_met` and `reason_code`. `get_stats()` returns contract-wide counters. A second `adjudicate` call must fail with `[EXPECTED] case is not DELIVERED` — verdicts are final.
