import Message from "../otherComponents/Message";

export default function ChatView() {
  return (
    <>
      <div className="hero bg-base-200 min-h-screen">
        <div className="hero-content text-center">
          <div className="max-w-lg">
            <h1 className="text-5xl font-bold py-2">Chatting with GAIdance Agent</h1>
            <Message aImessage={true} message="hello this is DarIA" ></Message>
            <Message aImessage={false} message="Hello this is the user" ></Message>
            <input type="text" placeholder="Type here" className="input" />
            <button className="btn btn-primary px-2 m-2">Send message</button>
          </div>
        </div>
      </div> 
    </>
  )
}

