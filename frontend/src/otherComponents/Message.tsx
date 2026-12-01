
interface MessageProps {
    aImessage: boolean,
    message: string
}

function Message ({aImessage, message}:MessageProps){
    const colourClass = aImessage ? "chat-bubble-secondary" : "chat-bubble-primary"
    const positionClass = aImessage ? "chat-end" : "chat-start"

    return (
        <div className={`chat ${positionClass}`}>
            <div className={`chat-bubble ${colourClass}`}>{message}</div>
        </div>
    )
}

export default Message

