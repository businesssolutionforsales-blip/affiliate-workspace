const clean = (x) => String(x ?? "").slice(0, 160);
export function transaction(r) {
  return {
    id: clean(r.id),
    date: clean(r.transactionDate).slice(0, 10),
    amount: clean(r.commissionAmount?.amount),
    currency: clean(r.commissionAmount?.currency),
    status: clean(r.commissionStatus),
    paid: r.paidToPublisher === true,
    sub: clean(r.clickRefs?.clickRef || r.clickRef),
    type: clean(r.type),
  };
}
export default async function handler(req, res) {
  res.setHeader("Cache-Control", "no-store");
  const auth = req.headers.authorization;
  if (
    req.method !== "POST" ||
    !req.headers["content-type"]?.includes("application/json")
  )
    return res.status(405).end();
  if (!/^Bearer [!-~]{1,700}$/.test(auth))
    return res.status(401).json({ error: "token" });
  const { action, publisher, start, end, org, channel, dueAt, text } =
    req.body || {};
  const headers = { Authorization: auth, "Content-Type": "application/json" };
  const options = {
    headers,
    signal: AbortSignal.timeout(14500),
    redirect: "error",
  };
  const invalid = () => res.status(400).json({ error: "input" });
  const id = (x) => typeof x === "string" && /^[a-z0-9_-]{1,100}$/i.test(x);
  try {
    if (action === "awin") {
      const valid = (d) =>
        /^\d{4}-\d\d-\d\d$/.test(d) &&
        Number.isFinite(Date.parse(d)) &&
        new Date(d).toISOString().startsWith(d);
      if (
        !/^\d{1,16}$/.test(publisher) ||
        !valid(start) ||
        !valid(end) ||
        end < start ||
        Date.parse(end) - Date.parse(start) > 30 * 86400000
      )
        return invalid();
      const params = new URLSearchParams({
        startDate: start + "T00:00:00Z",
        endDate: end + "T23:59:59Z",
        timezone: "UTC",
        dateType: "transaction",
      });
      const r = await fetch(
        "https://api.awin.com/publishers/" +
          publisher +
          "/transactions/?" +
          params,
        options,
      );
      if (!r.ok) return res.status(422).json({ error: "provider" });
      const data = await r.json();
      if (!Array.isArray(data) || data.length > 5000)
        return res.status(422).json({ error: "range" });
      return res.json({ rows: data.map(transaction) });
    }
    let query;
    if (action === "orgs") query = "query {account{organizations{id name}}}";
    else if (action === "channels" && id(org))
      query =
        "query {channels(input:{organizationId:" +
        JSON.stringify(org) +
        "}){id displayName name service isQueuePaused}}";
    else if (
      action === "schedule" &&
      id(channel) &&
      typeof text === "string" &&
      text.trim() &&
      text.length <= 5000 &&
      typeof dueAt === "string" &&
      Date.parse(dueAt) > Date.now() + 60000
    ) {
      query =
        "mutation {createPost(input:{channelId:" +
        JSON.stringify(channel) +
        ",text:" +
        JSON.stringify(text) +
        ",schedulingType:automatic,mode:customScheduled,dueAt:" +
        JSON.stringify(new Date(dueAt).toISOString()) +
        "}){... on PostActionSuccess {post{id}} ... on MutationError {message}}}";
    } else return invalid();
    const r = await fetch("https://api.buffer.com", {
      ...options,
      method: "POST",
      body: JSON.stringify({ query }),
    });
    const result = await r.json();
    const data = result.data;
    if (action === "schedule" && data?.createPost?.post?.id)
      return res.json({ id: data.createPost.post.id });
    if (!r.ok || result.errors || !data || action === "schedule")
      return res.status(422).json({ error: "provider" });
    return res.json({
      rows: action === "orgs" ? data.account.organizations : data.channels,
    });
  } catch {
    return res.status(502).json({ error: "connection" });
  }
}
