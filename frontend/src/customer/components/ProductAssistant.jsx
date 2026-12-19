import { useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { ArrowRight, LoaderCircle, MessageCircle, Mic, Send, X } from "lucide-react";
import api from "../../services/api";
import { formatCurrency } from "../../utils/currency";
import { handleProductImageError } from "../../utils/images";

const welcomeMessage = { role: "assistant", text: "What can I help you find?" };

function ProductAssistant() {
  const [open, setOpen] = useState(false);
  const [input, setInput] = useState("");
  const [messages, setMessages] = useState([welcomeMessage]);
  const [busy, setBusy] = useState(false);
  const [listening, setListening] = useState(false);
  const [voiceError, setVoiceError] = useState("");
  const [answerMode, setAnswerMode] = useState("");
  const recognitionRef = useRef(null);
  const endRef = useRef(null);
  const busyRef = useRef(false);
  const SpeechRecognition = typeof window !== "undefined" && (window.SpeechRecognition || window.webkitSpeechRecognition);

  useEffect(() => {
    if (open) endRef.current?.scrollIntoView({ block: "end" });
  }, [messages, open]);

  useEffect(() => () => recognitionRef.current?.abort(), []);

  const sendMessage = async (value) => {
    const request = value.trim();
    if (!request || busyRef.current) return;

    busyRef.current = true;
    setBusy(true);
    setInput("");
    setVoiceError("");
    const history = messages.slice(-6).map((message) => ({ role: message.role, text: message.text || message.message }));
    setMessages((current) => [...current, { role: "user", text: request }]);

    try {
      const { data } = await api.post("/products/chat", { message: request, history });
      setMessages((current) => [...current, { role: "assistant", ...data }]);
      setAnswerMode(data.mode);
    } catch (error) {
      setMessages((current) => [...current, {
        role: "assistant",
        text: error.response?.data?.message || "I couldn't check the catalog right now. Please try again.",
      }]);
    } finally {
      busyRef.current = false;
      setBusy(false);
    }
  };

  const startVoice = () => {
    if (!SpeechRecognition || listening || busy) return;
    setVoiceError("");
    const recognition = new SpeechRecognition();
    recognitionRef.current = recognition;
    recognition.lang = navigator.language || "en-IN";
    recognition.interimResults = false;
    recognition.continuous = false;
    recognition.onresult = (event) => {
      const transcript = event.results[0]?.[0]?.transcript?.trim();
      if (transcript) sendMessage(transcript);
    };
    recognition.onerror = (event) => {
      if (event.error !== "aborted") setVoiceError("Voice input failed. Please type your request.");
    };
    recognition.onend = () => {
      setListening(false);
      recognitionRef.current = null;
    };
    try {
      recognition.start();
      setListening(true);
    } catch (_error) {
      setVoiceError("Voice input is unavailable. Please type your request.");
    }
  };

  const close = () => {
    recognitionRef.current?.abort();
    setListening(false);
    setOpen(false);
  };

  return (
    <>
      {!open && (
        <button type="button" className="assistant-launcher" onClick={() => setOpen(true)} aria-label="Open product assistant" title="Product assistant">
          <MessageCircle size={22} aria-hidden="true" />
        </button>
      )}
      {open && (
        <section className="assistant-panel" aria-label="Product assistant">
          <header className="assistant-header">
            <div>
              <strong>Product assistant</strong>
              <span>{answerMode === "catalog" ? "Catalog search" : "NovaMart"}</span>
            </div>
            <button type="button" className="assistant-icon-button" onClick={close} aria-label="Close product assistant" title="Close">
              <X size={20} aria-hidden="true" />
            </button>
          </header>

          <div className="assistant-messages" role="log" aria-live="polite" aria-relevant="additions">
            {messages.map((message, index) => (
              <div key={index} className={`assistant-message ${message.role}`}>
                <p>{message.text || message.message}</p>
                {message.unavailable && <p className="assistant-unavailable">Out of stock: {message.unavailable.title}</p>}
                {message.products?.map((product) => (
                  <Link key={product._id} to={`/product/${product._id}`} className="assistant-product" onClick={close}>
                    <img src={product.image} alt="" onError={handleProductImageError} />
                    <span>
                      <strong>{product.title}</strong>
                      <small>{formatCurrency(product.price)} | {product.category}</small>
                    </span>
                  </Link>
                ))}
                {message.action && (
                  <Link to={message.action.href} className="assistant-action" onClick={close}>
                    {message.action.label}<ArrowRight size={16} aria-hidden="true" />
                  </Link>
                )}
              </div>
            ))}
            {busy && <p className="assistant-thinking"><LoaderCircle size={16} className="assistant-spinner" aria-hidden="true" /> Checking products...</p>}
            <div ref={endRef} />
          </div>

          {voiceError && <p className="assistant-voice-error" role="alert">{voiceError}</p>}
          <form className="assistant-composer" onSubmit={(event) => { event.preventDefault(); sendMessage(input); }}>
            <input
              type="text"
              aria-label="Your product request"
              placeholder="What do you need?"
              maxLength={250}
              value={input}
              onChange={(event) => setInput(event.target.value)}
            />
            <button type="button" className={listening ? "assistant-icon-button listening" : "assistant-icon-button"} onClick={startVoice} disabled={!SpeechRecognition || busy} aria-label={listening ? "Listening" : "Speak your request"} title={SpeechRecognition ? "Speak your request" : "Voice input unavailable in this browser"}>
              <Mic size={20} aria-hidden="true" />
            </button>
            <button type="submit" className="assistant-send" disabled={!input.trim() || busy} aria-label="Send request" title="Send request">
              <Send size={18} aria-hidden="true" />
            </button>
          </form>
        </section>
      )}
    </>
  );
}

export default ProductAssistant;
