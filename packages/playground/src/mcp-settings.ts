/**
 * The Settings tab's MCP section: shows whether the dev server's MCP is on, starts
 * and stops it, and shows or replaces its token. The section stays hidden where
 * the dev server does not answer, as in a build.
 */
const ENDPOINT = "/__mariner/mcp";

interface McpStatus {
  readonly state: "on" | "off" | "failed";
  readonly url?: string;
  readonly message?: string;
  readonly tokenFromEnv: boolean;
}

interface Answer {
  readonly status: McpStatus;
  readonly token?: string;
}

const ask = async (action: string): Promise<Answer> => {
  const response = await fetch(ENDPOINT, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ action }),
  });
  const body = (await response.json()) as Answer & { error?: string };
  if (!response.ok) throw new Error(body.error ?? `The dev server answered ${response.status}.`);
  return body;
};

export const connectMcpSettings = async (section: HTMLDetailsElement): Promise<void> => {
  const find = <T extends HTMLElement>(selector: string) => section.querySelector<T>(selector) as T;
  const statusLine = find<HTMLParagraphElement>("#mcp-status");
  const toggle = find<HTMLButtonElement>("#mcp-toggle");
  const tokenText = find<HTMLElement>("#mcp-token");
  const show = find<HTMLButtonElement>("#mcp-show");
  const copy = find<HTMLButtonElement>("#mcp-copy");
  const regenerate = find<HTMLButtonElement>("#mcp-regenerate");
  const note = find<HTMLParagraphElement>("#mcp-note");

  let status: McpStatus | undefined;
  let shown = false;

  const fail = (error: unknown) => {
    note.textContent = error instanceof Error ? error.message : String(error);
  };

  const render = (next: McpStatus) => {
    status = next;
    statusLine.textContent =
      next.state === "on"
        ? `Running at ${next.url}`
        : next.state === "failed"
          ? `Cannot start: ${next.message}`
          : "Stopped. No AI can connect.";
    toggle.textContent = next.state === "on" ? "Stop" : "Start";
    regenerate.disabled = next.tokenFromEnv;
    note.textContent = next.tokenFromEnv ? "MARINER_MCP_TOKEN sets the token, so it can't be replaced here." : "";
    if (!shown) tokenText.textContent = "hidden";
  };

  /** Runs an action that changes the server, and shows what it left. */
  const act = async (action: string) => {
    try {
      note.textContent = "";
      render((await ask(action)).status);
    } catch (error) {
      fail(error);
    }
  };

  toggle.addEventListener("click", () => void act(status?.state === "on" ? "stop" : "start"));

  show.addEventListener("click", async () => {
    if (shown) {
      shown = false;
      tokenText.textContent = "hidden";
      show.textContent = "Show token";
      return;
    }
    try {
      const { token } = await ask("token");
      shown = true;
      tokenText.textContent = token ?? "";
      show.textContent = "Hide token";
    } catch (error) {
      fail(error);
    }
  });

  copy.addEventListener("click", async () => {
    try {
      const url = status?.url;
      if (url === undefined) throw new Error("Start MCP first: there is no address to connect to.");
      const { token } = await ask("token");
      await navigator.clipboard.writeText(
        `claude mcp add --transport http mariner ${url} --header "Authorization: Bearer ${token ?? ""}"`,
      );
      note.textContent = "Copied. Paste it in a terminal to connect Claude Code.";
    } catch (error) {
      fail(error);
    }
  });

  regenerate.addEventListener("click", () => {
    if (!window.confirm("Make a new token? An AI connected with the old one is disconnected.")) return;
    shown = false;
    show.textContent = "Show token";
    void act("regenerate");
  });

  try {
    const { status: first } = await ask("status");
    render(first);
    section.hidden = false;
  } catch {
    // The dev server has no MCP here: the section stays hidden.
  }
};
