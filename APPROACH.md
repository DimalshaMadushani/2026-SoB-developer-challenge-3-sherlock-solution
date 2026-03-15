# Chain Analysis Approach

This project implements a heuristic-based chain analysis engine that analyzes Bitcoin transactions extracted from raw block data and attempts to infer behavioral patterns such as payments, consolidations, CoinJoin transactions, and address reuse.

Because Bitcoin transactions do not explicitly encode ownership relationships, the analysis relies on **probabilistic heuristics**. These heuristics identify patterns that commonly occur in wallet software or privacy techniques. Each heuristic reports whether it detected a pattern and assigns a confidence level based on the strength of the evidence.

The engine processes parsed transaction data and produces machine-readable JSON outputs and human-readable Markdown reports summarizing the findings.

---

# Heuristics Implemented

The system implements the following eight heuristics:

1. Common Input Ownership Heuristic (`cioh`)
2. Change Detection (`change_detection`)
3. Address Reuse (`address_reuse`)
4. CoinJoin Detection (`coinjoin`)
5. Consolidation Detection (`consolidation`)
6. Self-Transfer Detection (`self_transfer`)
7. OP_RETURN Analysis (`op_return`)
8. Round Number Payment Detection (`round_number_payment`)

Each heuristic is described below.

---

# 1. Common Input Ownership Heuristic (CIOH)

### What it detects

The Common Input Ownership Heuristic assumes that **all inputs of a transaction are controlled by the same entity**. If multiple UTXOs are spent together, the wallet signing the transaction must possess the private keys for all those inputs.

This heuristic is widely used in blockchain analysis to cluster addresses belonging to the same user.

### How it is detected / computed

The heuristic flags transactions where:

* The transaction contains **two or more inputs**

```
detected = len(tx.Vin) >= 2
```

The number of inputs is also recorded as metadata.

### Confidence model

Confidence increases with the number of inputs:

| Input Count | Confidence |
| ----------- | ---------- |
| 2–4 inputs  | medium     |
| ≥5 inputs   | high       |

More inputs increase the likelihood that the inputs belong to the same wallet performing UTXO aggregation.

### Limitations

False positives may occur in:

* **CoinJoin transactions**, where multiple users intentionally combine inputs.
* **Collaborative transactions** such as PayJoin.
* **Multisig coordination systems**.

False negatives occur when wallets deliberately avoid combining UTXOs.

---

# 2. Change Detection

### What it detects

This heuristic identifies the **likely change output** in a transaction.

In most payments, a wallet spends inputs and sends:

* one output to the recipient
* one output back to itself as change

Identifying change outputs helps separate **payments from internal transfers**.

### How it is detected / computed

The algorithm evaluates every output and assigns a score based on several signals:

1. **Script type matching**
   The change output usually uses the same script type as the inputs.

2. **Output position heuristic**
   Many wallets place change as the **last output**.

3. **Round value analysis**
   Payment outputs often have round values, while change outputs tend to have irregular values.

4. **Equal-output penalty**
   Equal-value outputs may indicate CoinJoin transactions and reduce confidence.

5. **OP_RETURN penalty**
   OP_RETURN outputs cannot be change outputs.

The output with the highest score is selected as the likely change output.

### Confidence model

Confidence is derived from the final score:

| Score | Confidence |
| ----- | ---------- |
| <2    | low        |
| 2–3   | medium     |
| ≥4    | high       |

### Limitations

False positives may occur when:

* Wallets randomize output ordering
* Payments are not round amounts
* Multiple outputs have similar properties

False negatives occur when:

* wallet privacy techniques obscure change outputs
* CoinJoin patterns interfere with detection

---

# 3. Address Reuse Detection

### What it detects

This heuristic identifies when an address appears:

* in both **inputs and outputs of the same transaction**
* in **multiple transactions within the same block**

Address reuse weakens privacy and allows clustering of transactions belonging to the same entity.

### How it is detected / computed

Two checks are performed:

1. **Intra-transaction reuse**

```
intersection(inputs, outputs)
```

2. **Cross-transaction reuse within block**

Addresses appearing multiple times across transactions in the same block are tracked.

### Confidence model

| Situation              | Confidence |
| ---------------------- | ---------- |
| Same transaction reuse | high       |
| Reuse across block     | medium     |

### Limitations

False positives are rare but possible in:

* multisig coordination
* service wallets that reuse addresses intentionally

False negatives occur when wallets strictly follow best practices and avoid address reuse.

---

# 4. CoinJoin Detection

### What it detects

CoinJoin is a privacy technique where multiple users combine transactions to obscure ownership relationships.

Typical CoinJoin patterns include:

* many inputs
* many outputs
* several **equal-value outputs**

### How it is detected / computed

A transaction is classified as CoinJoin when:

```
input_count ≥ 3
output_count ≥ 4
equal_output_count ≥ 3
```

Equal-value outputs strongly indicate mixing behavior.

### Confidence model

| Equal Outputs | Confidence |
| ------------- | ---------- |
| ≥3 outputs    | medium     |
| ≥5 outputs    | high       |

### Limitations

False positives may occur in:

* batch payments
* airdrop-style transactions

False negatives occur if:

* output values differ slightly
* mixing protocols randomize output values

---

# 5. Consolidation Detection

### What it detects

Consolidation transactions occur when wallets **merge many small UTXOs into a small number of outputs**, usually for wallet maintenance or fee optimization.

### How it is detected / computed

The heuristic detects:

```
input_count ≥ 5
output_count ≤ 2
dominant_input_script_share ≥ 0.6
```

This pattern suggests the same entity is collecting funds into fewer outputs.

### Confidence model

| Inputs | Confidence |
| ------ | ---------- |
| 5–9    | medium     |
| ≥10    | high       |

### Limitations

False positives may occur in:

* high-value payments with many inputs
* some exchange withdrawals

False negatives occur when consolidation transactions produce multiple outputs.

---

# 6. Self-Transfer Detection

### What it detects

Self-transfer transactions occur when funds are moved between addresses controlled by the same entity.

This often happens during wallet reorganization or key rotation.

### How it is detected / computed

The heuristic checks:

```
output_count ≤ 2
all outputs match dominant input script type
input-output address reuse exists
not coinjoin
```

If these conditions are met, the transaction likely belongs to the same owner.

### Confidence model

| Condition              | Confidence |
| ---------------------- | ---------- |
| script type match      | medium     |
| address reuse detected | high       |

### Limitations

False positives may occur when:

* recipients share the same script type
* wallets reuse addresses

False negatives occur when wallets avoid address reuse.

---

# 7. OP_RETURN Analysis

### What it detects

OP_RETURN outputs store arbitrary metadata in the blockchain. These are often used by protocols such as:

* Omni Layer
* OpenTimestamps
* Counterparty

### How it is detected / computed

Outputs with the `OP_RETURN` script type are extracted and their embedded data analyzed.

Protocol identification is based on known prefixes:

| Prefix                 | Protocol       |
| ---------------------- | -------------- |
| `omni`                 | Omni Layer     |
| `OTS`                  | OpenTimestamps |
| specific hex signature | Counterparty   |

### Confidence model

Presence of OP_RETURN output results in **high confidence detection**, since OP_RETURN is explicit.

### Limitations

Protocol classification may fail when:

* the data format is unknown
* the prefix does not match known patterns

---

# 8. Round Number Payment Detection

### What it detects

Payment outputs often use **round BTC values**, such as:

* 0.1 BTC
* 0.01 BTC
* 1 BTC

Round values are more likely to represent **payment amounts**, while irregular values often correspond to change outputs.

### How it is detected / computed

Outputs are analyzed for patterns such as:

* whole BTC values
* multiples of common denominations
* large round satoshi values

The heuristic records:

* output indexes
* round value categories

### Confidence model

| Value Type                      | Confidence |
| ------------------------------- | ---------- |
| minor round amounts             | medium     |
| whole BTC or large round values | high       |

### Limitations

False positives occur when:

* change outputs accidentally appear round

False negatives occur when:

* payment amounts are irregular

---

# Transaction Classification

After heuristic evaluation, transactions are classified into one of six categories:

* `coinjoin`
* `consolidation`
* `self_transfer`
* `batch_payment`
* `simple_payment`
* `unknown`

Classification prioritizes stronger signals:

1. CoinJoin
2. Consolidation
3. Self-transfer
4. Batch payment
5. Simple payment

Batch payments are detected when a transaction has:

```
change_detection = true
cioh = true
output_count ≥ 3
```

---

# Architecture Overview

The system is implemented using **Go** for the backend analysis engine and **TypeScript/React** for the web visualization interface.

### Core components

```
Raw Block Files
   ↓
Transaction Parser
   ↓
Transaction Report Builder
   ↓
Heuristic Engine
   ↓
Classification Engine
   ↓
JSON + Markdown Reports
   ↓
Web Visualization UI
```

### Data Flow

1. Raw block files (`blk*.dat`) are parsed to extract blocks and transactions.
2. Transaction inputs and outputs are decoded along with script types and addresses.
3. The heuristic engine analyzes each transaction using the eight heuristics.
4. Results are aggregated into block-level and file-level statistics.
5. The CLI produces:

   * JSON machine-readable reports
   * Markdown human-readable reports.
6. The web UI loads JSON results and provides interactive exploration.

---

# Trade-offs and Design Decisions

### Accuracy vs Performance

Heuristics were designed to run efficiently across thousands of transactions per block.
More complex clustering algorithms were avoided to keep analysis fast.

### Simplicity vs Coverage

The heuristics focus on **well-known patterns** used in wallet behavior.
More advanced techniques such as graph clustering and machine learning were intentionally avoided to maintain transparency and interpretability.

### Deterministic Analysis

All heuristics are deterministic and rule-based, ensuring reproducible results for the same dataset.

### Modular Heuristic Design

Each heuristic is implemented independently. This allows future heuristics (e.g., peeling chain detection) to be added without modifying the core architecture.

---

# Known Limitations

Because heuristics are probabilistic, the system cannot guarantee correct ownership inference.

Key limitations include:

* Privacy techniques such as **CoinJoin or PayJoin** may invalidate CIOH assumptions.
* Wallet implementations vary and may randomize output ordering.
* Batch payments may resemble CoinJoin patterns.
* Address reuse detection is limited to block scope.
* Peeling chain detection requires cross-block temporal analysis.

These limitations are inherent to heuristic-based blockchain analysis.

---

## References

1. Meiklejohn, S., Pomarole, M., Jordan, G., Levchenko, K., McCoy, D., Voelker, G., & Savage, S.
   **A Fistful of Bitcoins: Characterizing Payments Among Men with No Names.**
   Proceedings of the 2013 Internet Measurement Conference (IMC).

2. Goldfeder, S., Kalodner, H., Reisman, D., & Narayanan, A.
   **When the Cookie Meets the Blockchain: Privacy Risks of Web Payments via Cryptocurrencies.**
   IEEE Security & Privacy Symposium.

3. Antonopoulos, A. M.
   **Mastering Bitcoin (2nd Edition)**

4. Bitcoin Wiki — Script and Transaction Documentation
    [https://en.bitcoin.it/wiki](https://en.bitcoin.it/wiki)