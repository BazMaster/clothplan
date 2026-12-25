# 5. A shared plan lives in the link

**Problem.** People want to send a plan, but the project has no server.

**Options.**

1. A server with saved plans. Costs money, and holds other people's data.
2. The plan inside the address, after `#`. Browsers do not send this part to the server.

**Choice.** Option 2: `#plan=1.` and the plan as base64url JSON without field names. The number is the format version. `decodePlan` checks the length, the shape and the range of every value and rejects the whole plan on the first mistake. The same code reads the plan saved in the browser, so there is one place to get right.

A plan from a link never replaces the person's own saved plan without a click.

**Cost.** Long plans make long links: some chat programs may cut them. A cut link is reported as damaged.
