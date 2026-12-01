import { useState } from "react";
import type { SubmitEvent } from "react";
import Message from "../otherComponents/Message";
import type { MessageBody } from '../types/MessageBody'



function ChatView() {
  const [messages, setMessages] = useState<MessageBody[]>([]);

  function submitMessage(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    const message = new FormData(form).get("message");
    if (typeof message !== "string" || !message.trim()) return;
    const newMsg : MessageBody = {message : message.trim(), ai : false}

    setMessages((previousMessages) => [...previousMessages, newMsg]);
    form.reset();
  }

  return (
    <main className="mt-6 grid grid-cols-12">
      <div className="hero col-span-10 col-start-2 bg-base-200 rounded-box">
        <div className="hero-content w-full max-w-none flex-col px-0 text-center">
          <h1 className="max-w-lg py-2 text-5xl font-bold">GAIdance Agent</h1>
          <div className="w-full wrap-anywhere px-2.5">
            <Message aImessage={true} message="hello this is DarIA" ></Message>
            <Message aImessage={false} message="Hello this is the user" ></Message>
            {messages.map((message, index) => (
              <Message key={index} aImessage={message.ai} message={message.message} />
            ))}
          </div>
          <form className="grid w-full grid-cols-12" onSubmit={submitMessage}>
            <input
              type="text"
              name="message"
              aria-label="Message"
              placeholder="Type here"
              className="input col-start-2 col-span-8 min-w-0 w-full"
            />
            <button
              type="submit"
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
