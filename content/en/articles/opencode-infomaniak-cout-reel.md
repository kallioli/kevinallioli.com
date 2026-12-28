---
title: "opencode on Infomaniak's models: what it really costs"
date: 2026-12-27
draft: false
slug: "opencode-infomaniak-real-cost"
description: "I plugged opencode into Infomaniak's AI Services, compared eight models on tested code, then checked against the invoice. The displayed cost was four to five times too low."
pillar: "Applied AI"
tags: ["ai", "opencode", "infomaniak", "llm", "agents", "costs"]
robots: "noindex, nofollow"
build:
  list: never
sitemap:
  disable: true
---

I wanted to run opencode, a command-line coding agent, on the models hosted by
Infomaniak. Open models, hosted in Switzerland, paid per token: on paper, that
is exactly what I am looking for.

After the first session, opencode showed me a cost. And then a simple
question: where does that number come from? Infomaniak's API returns no price
in its responses.

That question took me a day. Here is what I learned.

## The displayed number is a local estimate

opencode computes the cost itself. It takes the tokens returned by the API, in
the `usage` block of each response, and multiplies them by a price per
million. That price comes either from its built-in catalogue (models.dev, in
dollars) or from the `cost` field you put in the config.

In other words, the number has nothing to do with your invoice. It is only as
good as the prices you give it.

Since the API gives no price and no usable consumption data, I took the rates
from the Manager, on the AI Services page, and from the public price list. Per
million tokens, input then output:

| Model | Input | Output |
| --- | --- | --- |
| Kimi K2.6 | €0.60 | €3.00 |
| Qwen 3.5 397B | €0.80 | €3.60 |
| Gemma 4 31B | €0.20 | €0.40 |
| GLM 5.3 Flash | €0.10 | €0.40 |

## Eight models, one task

To compare them, I gave every model the same task: three small Python modules,
with 5 visible tests. I then graded the result with 33 hidden tests the model
had never seen.

| Model | Tests passed | Time | Cost |
| --- | --- | --- | --- |
| Kimi K2.6 | 33 | 37 s | €0.059 |
| GLM 5.3 Flash | 33 | 108 s | €0.053 |
| Gemma 4 31B | 32 | 39 s | €0.021 |
| Qwen 3.5 397B | 32 | 47 s | €0.078 |
| Qwen 3.8 27B | 32 | 110 s | €0.234 |
| Ministral 14B | 25 | cut at 600 s | €0.483 |
| Mistral Small 4 | 8 | cut at 600 s | €0.018 (underestimated) |
| Apertus v1.5 70B | 2 | 4 s | €0.005 |

What struck me: Gemma 4, with 31 billion parameters, ties with Qwen 3.5 and its
397 billion. A bigger model is not necessarily better at this kind of task.

![Horizontal bars: Kimi K2.6 and GLM 5.3 Flash pass 33 tests out of 33, Gemma 4, Qwen 3.5 and Qwen 3.8 pass 32, Ministral 14B 25, Mistral Small 4 8 and Apertus 2. Costs range from €0.005 for Apertus to €0.483 for Ministral.](img/articles/opencode-infomaniak/en-modeles.svg "The most expensive is not the best: Ministral cost eight times more than Kimi for 25 tests out of 33. Logos: Lobe Icons (MIT), and Swiss AI Initiative for Apertus.")

The bottom of the table is worth a closer look too:

- **Apertus** writes its tool calls as text instead of running them. In
  opencode, it is unusable.
- **Mistral Small 4** handed the work to a sub-agent that got stuck. Then it
  announced "task done, tests passing" while the tests were failing.
- **Ministral 14B** went round in circles for ten minutes, and ended up the
  most expensive of the comparison.

## A more serious project

Three small modules is a bit short. So I tried a bigger project: a
command-line task manager with SQLite, a filter language, recurring tasks,
import and export. Graded on 70 hidden tests, with a €2 cap and an automatic
stop if it was reached.

The idea was to compare two ways of working: one small model doing everything,
or a small model planning and a bigger one building.

| Setup | Tests passed | Time | Cost |
| --- | --- | --- | --- |
| Gemma alone (plan and build) | 59 | 2 min 26 s | €0.06 |
| Gemma plans, Kimi builds | 65 | 8 min 29 s | €1.14 |

The difference is not only the model, it is the method. Kimi wrote 69 tests of
its own and looped until they passed. Gemma stopped as soon as the three
visible tests passed.

Kimi is not perfect either: its JSON import crashes as soon as a task has
labels. So it cannot read back its own export.

Another costly detail: on its very first step, Kimi reasoned up to the 32,000
reasoning-token limit without writing a single line. opencode cut it off, and
that step alone cost me about 10 cents. Reasoning is billed as output, at the
high price.

## The trap of the model that never ran

My first run of the combo did not test the combo.

I was switching from the `plan` agent to the `build` agent in the same
session. Except opencode kept the session's model: Gemma did everything, Kimi
never ran. I only spotted it because the price per step did not match Kimi's
rates.

The fix is simple: set an explicit model on each agent. Without it, the model
doing the work is not necessarily the one you think.

## The real finding: the cache

At the end of the day, I checked my numbers against the invoice in the
Manager. Nothing matched.

A coding agent sends the whole conversation back at every step. Most of those
tokens are read from the cache.

![Bar chart of Kimi's 38 steps: at every step the part read from the cache grows, from 7,000 tokens at the first step to more than 61,000 at the last, while new input tokens stay small. In total, 1.48 million tokens read from the cache.](img/articles/opencode-infomaniak/en-cache-par-etape.svg "At every tool call, the agent sends the whole history again. The new part is tiny.")

At many providers, those tokens cost much less than
normal input. Infomaniak's public price list says nothing about it, so I
tested both assumptions:

| Assumption | Day total |
| --- | --- |
| Free cache | about €0.50 |
| Cache at the input price | about €2.20 |
| Invoiced (Manager) | €2.394 |

The second one matches. On my invoice, tokens read from the cache are charged
at the full input price.

The result: opencode showed me a cost four to five times too low. On the big
project, 1.5 million cached tokens made up nearly 80% of Kimi's bill.

![Two bars: opencode estimated €0.25 for Kimi's build phase, the real invoice is €1.14, of which €0.89 is cache, that is 78%, €0.21 output and reasoning, and €0.04 input.](img/articles/opencode-infomaniak/en-facture.svg "Same session, two numbers: opencode's estimate and what is really invoiced.")

For a coding agent, the cache price matters more than the per-token price.

## My config

Here is the config I use now. Prices are in euros, and the cache is declared at
the input price so the estimate matches the invoice. Gemma plans, Kimi builds,
and GLM 5.3 Flash is the small model for side tasks (session titles,
summaries).

```json
{
  "$schema": "https://opencode.ai/config.json",
  "provider": {
    "infomaniak": {
      "npm": "@ai-sdk/openai-compatible",
      "name": "Infomaniak AI",
      "options": {
        "baseURL": "https://api.infomaniak.com/2/ai/<PRODUCT_ID>/openai/v1",
        "apiKey": "{env:INFOMANIAK_AI_TOKEN}"
      },
      "models": {
        "moonshotai/Kimi-K2.6": {
          "name": "Kimi K2.6",
          "cost": { "input": 0.60, "output": 3.00, "cache_read": 0.60 },
          "limit": { "context": 256000, "output": 32000 }
        },
        "google/gemma-4-31B-it": {
          "name": "Gemma 4 31B",
          "cost": { "input": 0.20, "output": 0.40, "cache_read": 0.20 },
          "limit": { "context": 100000, "output": 32000 }
        },
        "zai-org/GLM-5.3-Flash": {
          "name": "GLM 5.3 Flash",
          "tool_call": true,
          "cost": { "input": 0.10, "output": 0.40, "cache_read": 0.10 },
          "limit": { "context": 400000, "output": 16384 }
        }
      }
    }
  },
  "model": "infomaniak/moonshotai/Kimi-K2.6",
  "small_model": "infomaniak/zai-org/GLM-5.3-Flash",
  "agent": {
    "plan": { "model": "infomaniak/google/gemma-4-31B-it" },
    "build": { "model": "infomaniak/moonshotai/Kimi-K2.6" }
  }
}
```

## Useful commands

```bash
# List the models opencode sees (also checks that the config loads)
opencode models

# Run a task without the UI, with output a script can parse
opencode run --standalone --auto --format json \
  -m infomaniak/moonshotai/Kimi-K2.6 "Read README.md and do the tasks"

# Chain plan then build in the same session
opencode run --standalone --auto --format json --agent plan "Make a plan"
opencode run --standalone --auto --format json --agent build \
  --session <session_id> "Implement the plan"
```

The `--format json` output gives, at every step, the input, output, reasoning
and cache tokens. That is what lets you recompute the cost yourself, and stop
the process when a cap is reached.

## What I take away

- The cost shown by a tool like opencode is an estimate. Check it against the
  invoice at least once.
- For a coding agent, the cache weighs more than the per-token price. Short
  sessions, and a small model for simple work.
- Set an explicit model per agent, or you do not know who is really working.
- Size is not everything: Gemma 4 matches Qwen 3.5 on a small task, for a
  quarter of the price.
- A model that says "tests passing" has to be checked. That is what hidden
  tests are for.

I made my own mistakes along the way. My first automatic grading was wrong:
Python's `-I` option prevented importing the code to grade, and every model
showed up as failing. I had also promised "a few cents" for a comparison that
cost nearly a euro.

The limits, to be honest: one task per test, one run per model, and the value
of the planning phase was not measured on its own. These are trends, not a
benchmark.

Total cost of the day of testing: about €2.36.
