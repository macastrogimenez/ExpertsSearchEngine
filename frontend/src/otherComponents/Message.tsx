
interface MessageProps {
    aImessage: boolean,
    message: string
}

function Message ({aImessage, message}:MessageProps){
    const colourClass = aImessage ? "chat-bubble-primary" : "chat-bubble-secondary"
    const positionClass = aImessage ? "chat-end" : "chat-start"

    return (
        <div className={`chat ${positionClass}`}>
            <div className={`chat-bubble ${colourClass}`}>{message}</div>
        </div>
    )
}

export default Message

