import { useEffect, useRef, useState } from "react";
import type { SubmitEvent } from "react";
import Message from "../otherComponents/Message";
import type { MessageBody } from '../types/MessageBody'

async function requestChatReply(query: string, history: MessageBody[]) {
  let contextualQuery = query;
  if (history.length > 0) {
    const previousTurns = history.map(({ ai, message }) => ({
      role: ai ? "assistant" : "user",
      content: message,
    }));
    contextualQuery = [
      'You are the assistant in this conversation. Messages labeled "assistant" are your own earlier replies to this user.',
      "Continue the same conversation and use your earlier replies as context when answering the latest user message.",
      `Conversation history: ${JSON.stringify(previousTurns)}`,
      `Latest user message:\n${query}`,
    ].join("\n\n");
  }

  const response = await fetch("/api/chat", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ query: contextualQuery }),
  });
  if (!response.ok) throw new Error(`Chat request failed (HTTP ${response.status}).`);

  const contentType = response.headers.get("Content-Type") ?? "";
  if (contentType.includes("text/plain")) {
    const reply = await response.text();
    if (reply.trim()) return reply;
  } else if (contentType.includes("application/json")) {
    const payload: unknown = await response.json();
    if (typeof payload === "string" && payload.trim()) return payload;
    if (typeof payload === "object" && payload !== null) {
      const reply = "answer" in payload ? payload.answer : "response" in payload ? payload.response : undefined;
      if (typeof reply === "string" && reply.trim()) return reply;
    }
  }

  throw new Error("Chat returned an unexpected response.");
}

function ChatView() {
  const [messages, setMessages] = useState<MessageBody[]>([]);
  const [isWaitingForReply, setIsWaitingForReply] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const transcriptRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const transcript = transcriptRef.current;
    if (transcript) transcript.scrollTop = transcript.scrollHeight;
  }, [messages, isWaitingForReply, error]);

  async function submitMessage(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault();
    if (isWaitingForReply) return;

    const form = event.currentTarget;
    const message = new FormData(form).get("message");
    const query = typeof message === "string" ? message.trim() : "";
    if (!query) return;

    setMessages((previousMessages) => [...previousMessages, { message: query, ai: false }]);
    form.reset();
    setError(null);
    setIsWaitingForReply(true);

    try {
      const reply = await requestChatReply(query, messages);
      setMessages((previousMessages) => [...previousMessages, { message: reply, ai: true }]);
    } catch {
      setError("Could not get a reply. Please try again.");
    } finally {
      setIsWaitingForReply(false);
    }
  }

  return (
    <main className="grid min-h-0 flex-1 grid-cols-12 grid-rows-[10%_80%_10%]">
      <div className="hero col-span-10 col-start-2 row-start-2 grid-rows-[minmax(0,1fr)] rounded-box bg-base-200">
        <div className="hero-content h-full min-h-0 w-full max-w-none flex-col px-0 text-center">
          <h1 className="max-w-lg shrink-0 py-2 text-5xl font-bold">GAIdance Agent</h1>
          <div ref={transcriptRef} className="min-h-0 w-full flex-1 overflow-y-auto wrap-anywhere px-2.5">
            {messages.map((message, index) => (
              <Message key={index} aImessage={message.ai} message={message.message} />
            ))}
            {isWaitingForReply && (
              <div className="flex justify-end" role="status">
                <span className="sr-only">Waiting for a reply</span>
                <span className="loading loading-dots loading-xl" aria-hidden="true"></span>
              </div>
            )}
            {error && <p className="text-error" role="alert">{error}</p>}
          </div>
          <form className="grid w-full shrink-0 grid-cols-12" onSubmit={submitMessage}>
            <input
              type="text"
              name="message"
              aria-label="Message"
              placeholder="Ask the GAIdance Agent to help you find an expert here"
              className="input col-start-2 col-span-8 min-w-0 w-full"
            />
            <button
              type="submit"
              disabled={isWaitingForReply}
              className="btn btn-primary col-start-10 col-span-3 w-full mx-1 leading-tight sm:px-2"
            >
              Send message
            </button>
          </form>
        </div>
      </div>
    </main>
  )
}

export default ChatView;
