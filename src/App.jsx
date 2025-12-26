import { useState, useEffect, useRef } from "react";
import "./App.css";

//  Message renderer
function MessageBubble({ text, type }) {
  const parts = text.split(/```/g);

  return (
    <div className={`chat-bubble ${type}`}>
      {parts.map((part, index) =>
        index % 2 === 1 ? (
          <pre key={index} className="code-block">
            <code>{part}</code>
          </pre>
        ) : (
          <span key={index}>{part}</span>
        )
      )}
    </div>
  );
}

function App() {
  const [messages, setMessages] = useState([]);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const [listening, setListening] = useState(false);
  const [pdfFile, setPdfFile] = useState(null);
  const [darkMode, setDarkMode] = useState(false);

  const recognitionRef = useRef(null);
  const fileInputRef = useRef(null);

  //  Speech recognition setup
  useEffect(() => {
    const SpeechRecognition =
      window.SpeechRecognition || window.webkitSpeechRecognition;

    if (!SpeechRecognition) {
      alert("Your browser does not support Speech Recognition.");
      return;
    }

    const recognition = new SpeechRecognition();
    recognition.lang = "en-US";
    recognition.interimResults = false;

    recognition.onresult = (event) => {
      const transcript = event.results[0][0].transcript;
      setInput(transcript);
      askBackend(); 
    };

    recognition.onend = () => setListening(false);
    recognitionRef.current = recognition;
  }, []);

  const speak = (text) => {
    const utter = new SpeechSynthesisUtterance(text);
    utter.lang = "en-US";
    window.speechSynthesis.speak(utter);
  };

  //  Normal question  PDF
  const askBackend = async () => {
    if (!input.trim() && !pdfFile) return;

    setLoading(true);
    try {
      let responseData;

      if (pdfFile) {
        const formData = new FormData();
        formData.append("file", pdfFile);

        const res = await fetch("https://chatai-backend-3.onrender.com/upload-pdf", {
          method: "POST",
          body: formData,
        });
        responseData = await res.json();
      } else {
        const res = await fetch("https://chatai-backend-3.onrender.com/ask", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ question: input }),
        });
        responseData = await res.json();
      }

      const answer = responseData.answer || "Sorry, something went wrong!";

      setMessages((m) => [
        ...m,
        {
          type: "student",
          text: pdfFile ? `Uploaded PDF: ${pdfFile.name}` : input,
        },
        { type: "teacher", text: answer },
      ]);

      setInput("");
      setPdfFile(null);
      speak(answer);
    } catch {
      setMessages((m) => [
        ...m,
        { type: "teacher", text: "Failed to process your request." },
      ]);
    } finally {
      setLoading(false);
    }
  };

  const toggleListening = () => {
    if (listening) recognitionRef.current.stop();
    else {
      setListening(true);
      recognitionRef.current.start();
    }
  };

  const toggleDarkMode = () => {
    setDarkMode(!darkMode);
    document.body.classList.toggle("dark-mode");
  };

  return (
    <div className="app-container">
      <h2 className="app-title">
        <img
          src="https://eduaiproject.eu/wp-content/uploads/2024/05/ICON_EduAI_1.jpg"
          alt="EduBot AI Logo"
          className="app-logo"
        />
        EduBot AI
      </h2>

      <div className="toggle-wrapper">
        <label className="switch">
          <input type="checkbox" checked={darkMode} onChange={toggleDarkMode} />
          <span className="slider round"></span>
        </label>
        <span>{darkMode ? "Dark Mode" : "Light Mode"}</span>
      </div>

      <div className="chat-container">
        {messages.map((m, i) => (
          <MessageBubble key={i} text={m.text} type={m.type} />
        ))}
        {loading && <div className="chat-bubble teacher">AI is thinking...</div>}
      </div>

      {/* 🔹 Input section */}
      <div className="input-container">
        <input
          type="file"
          accept="application/pdf"
          ref={fileInputRef}
          style={{ display: "none" }}
          onChange={(e) => setPdfFile(e.target.files[0])}
        />

        <button
          onClick={() => fileInputRef.current.click()}
          className="btn file-btn"
        >
          {pdfFile ? pdfFile.name : "Upload PDF"}
        </button>

        <input
          type="text"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder="Type your question..."
          onKeyDown={(e) => e.key === "Enter" && askBackend()}
        />

        <button onClick={askBackend} className="btn ask-btn">
          Send
        </button>

        <button onClick={toggleListening} className="btn voice-btn">
          <img
            src={listening ? "/mic-off.png" : "/mic-on.png"}
            alt="mic"
            className="mic-icon"
          />
        </button>
      </div>
    </div>
  );
}

export default App;
