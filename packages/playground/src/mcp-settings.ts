/**
 * The Settings panel's MCP section: shows whether the dev server's MCP is on, starts
 * and stops it, and shows or replaces its token. The section stays hidden where
 * the dev server does not answer, as in a build.
 */
const ENDPOINT = "/__mariner/mcp";

interface McpStatus {
  readonly state: "on" | "off" | "failed";
  readonly url?: string;
  readonly message?: string;
  readonly tokenFromEnv: boolean;
  readonly port: number;
  readonly portFromEnv: boolean;
}

interface Answer {
  readonly status: McpStatus;
  readonly token?: string;
}

const ask = async (action: string, port?: number): Promise<Answer> => {
  const response = await fetch(ENDPOINT, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ action, port }),
  });
  const body = (await response.json()) as Answer & { error?: string };
  if (!response.ok) throw new Error(body.error ?? `The dev server answered ${response.status}.`);
  return body;
};

export const connectMcpSettings = async (section: HTMLDetailsElement): Promise<void> => {
  const find = <T extends HTMLElement>(selector: string) => section.querySelector<T>(selector) as T;
  const statusLine = find<HTMLParagraphElement>("#mcp-status");
  const toggle = find<HTMLInputElement>("#mcp-toggle");
  const tokenText = find<HTMLElement>("#mcp-token");
  const show = find<HTMLButtonElement>("#mcp-show");
  const copy = find<HTMLButtonElement>("#mcp-copy");
  const regenerate = find<HTMLButtonElement>("#mcp-regenerate");
  const note = find<HTMLParagraphElement>("#mcp-note");
  const port = find<HTMLInputElement>("#mcp-port");

  let status: McpStatus | undefined;
  let shown = false;

  /** Puts one of a button's two icons on it, with the name for what it now does. */
  const face = (button: HTMLButtonElement, label: string, second: boolean) => {
    button.title = label;
    button.setAttribute("aria-label", label);
    button.querySelectorAll("svg").forEach((icon, index) => {
      icon.style.display = (index === 1) === second ? "" : "none";
    });
  };
  /** Shows the token, or with none, hides it. */
  const reveal = (token: string | undefined) => {
    shown = token !== undefined;
    tokenText.textContent = token ?? "••••••••";
    face(show, shown ? "Hide token" : "Show token", shown);
  };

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
    toggle.checked = next.state === "on";
    port.disabled = next.portFromEnv;
    port.title = next.portFromEnv ? "MARINER_MCP_PORT sets the port" : "";
    if (document.activeElement !== port) port.value = String(next.port);
    regenerate.disabled = next.tokenFromEnv;
    note.textContent = next.tokenFromEnv ? "MARINER_MCP_TOKEN sets the token, so it can't be replaced here." : "";
    if (!shown) reveal(undefined);
  };

  /** Runs an action that changes the server, and shows what it left. */
  const act = async (action: string, value?: number) => {
    try {
      note.textContent = "";
      render((await ask(action, value)).status);
    } catch (error) {
      fail(error);
    }
  };

  toggle.addEventListener("change", () => void act(toggle.checked ? "start" : "stop"));

  show.addEventListener("click", async () => {
    if (shown) return reveal(undefined);
    try {
      reveal((await ask("token")).token ?? "");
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
    reveal(undefined);
    void act("regenerate");
  });

  port.addEventListener("change", () => void act("port", Number(port.value)));

  try {
    const { status: first } = await ask("status");
    render(first);
    section.hidden = false;
  } catch {
    // The dev server has no MCP here: the section stays hidden.
  }
};
