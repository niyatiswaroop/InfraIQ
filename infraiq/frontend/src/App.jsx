import { useState, useEffect, useCallback } from "react";
import Topbar from "./components/Topbar";
import Sidebar from "./components/Sidebar";
import ChatArea from "./components/ChatArea";
import Toast from "./components/Toast";
import axios from "axios";

const API_BASE = "/api";

function App() {
  const [documents, setDocuments] = useState([]);
  const [messages, setMessages] = useState([]);
  const [toasts, setToasts] = useState([]);

  // Fetch existing documents on mount
  const refreshDocuments = useCallback(() => {
    axios
      .get(`${API_BASE}/upload/documents`)
      .then((res) => {
        const docs = res.data?.documents ?? res.data;
        if (Array.isArray(docs)) setDocuments(docs);
      })
      .catch(() => {});
  }, []);

  useEffect(() => {
    refreshDocuments();
  }, [refreshDocuments]);

  const showToast = useCallback((type, message) => {
    const id = Date.now() + Math.random();
    setToasts((prev) => [...prev, { id, type, message }]);
  }, []);

  const removeToast = useCallback((id) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const addDocument = useCallback(
    (doc) => {
      setDocuments((prev) => [...prev, doc]);
    },
    []
  );

  const deleteDocument = useCallback(
    async (filename) => {
      try {
        await axios.delete(
          `${API_BASE}/upload/document/${encodeURIComponent(filename)}`
        );
        refreshDocuments();
        showToast("success", `"${filename}" deleted.`);
      } catch (error) {
        const msg =
          error.response?.data?.error || error.message || "Delete failed.";
        showToast("error", msg);
      }
    },
    [refreshDocuments, showToast]
  );

  const clearChat = useCallback(() => {
    setMessages([]);
  }, []);

  const totalDocs = documents.length;

  return (
    <div id="app-root" className="flex h-screen flex-col overflow-hidden" style={{ background: "#0f0f13" }}>
      {/* Topbar */}
      <Topbar docCount={totalDocs} />

      {/* Main layout */}
      <div className="flex flex-1 overflow-hidden">
        {/* Sidebar */}
        <Sidebar
          documents={documents}
          onUploadSuccess={addDocument}
          onDeleteDocument={deleteDocument}
          showToast={showToast}
        />

        {/* Chat area */}
        <ChatArea
          messages={messages}
          setMessages={setMessages}
          showToast={showToast}
          clearChat={clearChat}
        />
      </div>

      {/* Toast stack */}
      <div className="fixed right-4 top-16 z-50 flex flex-col gap-2">
        {toasts.map((toast) => (
          <Toast key={toast.id} toast={toast} onDismiss={removeToast} />
        ))}
      </div>
    </div>
  );
}

export default App;
