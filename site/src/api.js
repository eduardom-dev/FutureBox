const apiUrl = import.meta.env.VITE_API_URL?.replace(/\/+$/, "");
export function connectMailbox(token) {
  async function call(path, method = "GET", body) {
    let response;
    try {
      response = await fetch(apiUrl + "/letters" + path, {
        method,
        cache: "no-store",
        headers: {
          Authorization: "Bearer " + token,
          ...(body && { "Content-Type": "application/json" }),
        },
        body: JSON.stringify(body),
        signal: AbortSignal.timeout(15000),
      });
    } catch {
      throw new Error("Couldn’t reach your mailbox. Check the connection and try again.");
    }
    const result = await response.json().catch(() => null);
    if (!response.ok || !result)
      throw new Error(result?.error || "Unexpected response from the mailbox.");
    return result;
  }
  return {
    list: () => call(""),
    edit: (id, cover) => call("/" + id, "PATCH", cover),
    remove: (id) => call("/" + id, "DELETE"),
    create: (input) => call("", "POST", input),
    open: (id) => call("/" + id + "/open", "POST"),
  };
}
