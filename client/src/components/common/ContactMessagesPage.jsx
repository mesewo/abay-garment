import { useCallback, useEffect, useState } from "react";
import axios from "axios";
import { Button } from "@/components/ui/button";

const nextStatus = {
  new: "in_progress",
  in_progress: "resolved",
  resolved: "in_progress",
};

const statusLabels = {
  new: "New",
  in_progress: "In progress",
  resolved: "Resolved",
};
const actionLabels = {
  new: "Start review",
  in_progress: "Mark as resolved",
  resolved: "Reopen",
};

export default function ContactMessagesPage() {
  const [messages, setMessages] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const loadMessages = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const { data } = await axios.get("/api/shop/contact/inbox");
      setMessages(data.messages);
    } catch (requestError) {
      setError(requestError.response?.data?.message || "Could not load contact messages.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadMessages();
  }, [loadMessages]);

  async function updateStatus(messageId, status) {
    try {
      const { data } = await axios.patch(`/api/shop/contact/inbox/${messageId}`, { status });
      setMessages((current) =>
        current.map((message) => (message._id === messageId ? data.message : message))
      );
    } catch (requestError) {
      setError(requestError.response?.data?.message || "Could not update this message.");
    }
  }

  return (
    <section className="space-y-5">
      <div className="flex items-center justify-between gap-3">
        <h2 className="text-2xl font-bold">Contact Messages</h2>
        <Button type="button" variant="outline" onClick={loadMessages} disabled={loading}>
          Refresh
        </Button>
      </div>
      {error && <p role="alert" className="text-sm text-destructive">{error}</p>}
      {loading ? (
        <p className="text-muted-foreground">Loading messages...</p>
      ) : messages.length === 0 ? (
        <p className="text-muted-foreground">No contact messages yet.</p>
      ) : (
        <div className="space-y-4">
          {messages.map((message) => (
            <article key={message._id} className="space-y-3 rounded-lg border bg-card p-5">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <h3 className="font-semibold">{message.subject}</h3>
                  <p className="text-sm text-muted-foreground">
                    {message.name} · <a className="underline" href={`mailto:${message.email}`}>{message.email}</a>
                  </p>
                </div>
                <span className="rounded-full bg-muted px-3 py-1 text-xs">
                  {statusLabels[message.status] || message.status}
                </span>
              </div>
              <p className="whitespace-pre-wrap text-sm">{message.message}</p>
              <div className="flex items-center justify-between gap-3">
                <time className="text-xs text-muted-foreground" dateTime={message.createdAt}>
                  {new Date(message.createdAt).toLocaleString()}
                </time>
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  onClick={() => updateStatus(message._id, nextStatus[message.status] || "in_progress")}
                >
                  {actionLabels[message.status] || "Start review"}
                </Button>
              </div>
            </article>
          ))}
        </div>
      )}
    </section>
  );
}
