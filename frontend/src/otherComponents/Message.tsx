import Markdown from "react-markdown";

interface MessageProps {
    aImessage: boolean,
    message: string
}

function Message ({aImessage, message}:MessageProps){
    const colourClass = aImessage ? "chat-bubble-secondary" : "chat-bubble-primary"
    const positionClass = aImessage ? "chat-end" : "chat-start"

    return (
        <div className={`chat ${positionClass}`}>
            <div className={`chat-bubble ${colourClass} ${aImessage ? "text-left" : ""}`}>
                {aImessage ? <Markdown skipHtml>{message}</Markdown> : message}
            </div>
        </div>
    )
}

export default Message

