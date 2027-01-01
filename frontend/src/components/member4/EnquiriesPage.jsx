import React, { useEffect, useState } from "react";
import {
  AlertCircle,
  Calendar,
  Check,
  CheckCircle2,
  Clock,
  HelpCircle,
  Inbox,
  Loader2,
  Mail,
  MapPin,
  MessageSquare,
  Phone,
  Send,
  Sparkles,
  Star,
  ThumbsDown,
  ThumbsUp,
  User,
  X,
} from "lucide-react";
import {
  ALL_STATUSES,
  ENQUIRY_TYPES,
  MESSAGE_TEMPLATES,
  VISIT_TIME_SLOTS,
} from "./studioOptions.js";
import { api } from "./api.js";
import StatusBadge from "./StatusBadge.jsx";

const TODAY_ISO = new Date().toISOString().split("T")[0];

function FeedbackIntelligenceSummary({ feedback }) {
  if (!feedback?.submittedAt) return null;

  return (
    <div
      style={{
        marginTop: 14,
        padding: 18,
        borderRadius: "var(--radius-lg)",
        background: "var(--bg-cream)",
        border: "1px solid var(--border-soft)",
      }}
    >
      <div
        style={{
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          gap: 10,
          flexWrap: "wrap",
          marginBottom: 10,
        }}
      >
        <span
          style={{
            display: "inline-flex",
            alignItems: "center",
            gap: 7,
            fontSize: "0.84rem",
            fontWeight: 700,
            color: "var(--ink-primary)",
          }}
        >
          <Sparkles size={15} style={{ color: "var(--accent-bronze)" }} />
          Post-Visit Feedback Intelligence
        </span>
        <span
          style={{
            display: "inline-flex",
            alignItems: "center",
            gap: 4,
            fontSize: "0.82rem",
            fontWeight: 700,
            color: "var(--accent-bronze-hover)",
          }}
        >
          <Star size={14} fill="currentColor" />
          {feedback.rating}/5
        </span>
      </div>

      {feedback.summary && (
        <p
          style={{
            margin: "0 0 12px",
            fontSize: "0.88rem",
            color: "var(--ink-primary)",
            lineHeight: 1.5,
          }}
        >
          {feedback.summary}
        </p>
      )}

      <div className="form-grid-2" style={{ gap: 10 }}>
        {feedback.likes && (
          <div
            style={{
              background: "#eef6f0",
              border: "1px solid #c6e0cc",
              borderRadius: "var(--radius-sm)",
              padding: "10px 12px",
              fontSize: "0.82rem",
            }}
          >
            <strong
              style={{
                display: "flex",
                alignItems: "center",
                gap: 5,
                color: "#21633a",
                marginBottom: 4,
              }}
            >
              <ThumbsUp size={13} /> Likes
            </strong>
            <span>{feedback.likes}</span>
          </div>
        )}
        {feedback.dislikes && (
          <div
            style={{
              background: "#fef3f2",
              border: "1px solid #fecdca",
              borderRadius: "var(--radius-sm)",
              padding: "10px 12px",
              fontSize: "0.82rem",
            }}
          >
            <strong
              style={{
                display: "flex",
                alignItems: "center",
                gap: 5,
                color: "#a62626",
                marginBottom: 4,
              }}
            >
              <ThumbsDown size={13} /> Dislikes
            </strong>
            <span>{feedback.dislikes}</span>
          </div>
        )}
        {feedback.concerns && (
          <div
            style={{
              background: "#fbf4e8",
              border: "1px solid #ebd7b7",
              borderRadius: "var(--radius-sm)",
              padding: "10px 12px",
              fontSize: "0.82rem",
            }}
          >
            <strong
              style={{
                display: "flex",
                alignItems: "center",
                gap: 5,
                color: "#82581d",
                marginBottom: 4,
              }}
            >
              <AlertCircle size={13} /> Concerns
            </strong>
            <span>{feedback.concerns}</span>
          </div>
        )}
        {feedback.unansweredQuestions && (
          <div
            style={{
              background: "#edf4f6",
              border: "1px solid #c6dfe6",
              borderRadius: "var(--radius-sm)",
              padding: "10px 12px",
              fontSize: "0.82rem",
            }}
          >
            <strong
              style={{
                display: "flex",
                alignItems: "center",
                gap: 5,
                color: "#1f5a6d",
                marginBottom: 4,
              }}
            >
              <HelpCircle size={13} /> Unanswered Questions
            </strong>
            <span>{feedback.unansweredQuestions}</span>
          </div>
        )}
      </div>
    </div>
  );
}

function PostVisitFeedbackForm({ item, onSubmitFeedback, submitting }) {
  const [open, setOpen] = useState(false);
  const [rating, setRating] = useState(5);
  const [likes, setLikes] = useState("");
  const [dislikes, setDislikes] = useState("");
  const [concerns, setConcerns] = useState("");
  const [unansweredQuestions, setUnansweredQuestions] = useState("");

  if (item.postVisitFeedback?.submittedAt) {
    return <FeedbackIntelligenceSummary feedback={item.postVisitFeedback} />;
  }

  if (!["Accepted", "Visit Scheduled", "Completed"].includes(item.status)) {
    return null;
  }

  if (!open) {
    return (
      <div style={{ marginTop: 14 }}>
        <button
          type="button"
          className="btn btn-accent btn-sm"
          onClick={() => setOpen(true)}
        >
          <Sparkles size={14} />
          Share Post-Visit Feedback
        </button>
      </div>
    );
  }

  const handleSubmit = (e) => {
    e.preventDefault();
    onSubmitFeedback(item._id, {
      rating,
      likes,
      dislikes,
      concerns,
      unansweredQuestions,
    });
  };

  return (
    <form
      onSubmit={handleSubmit}
      style={{
        marginTop: 14,
        padding: 18,
        borderRadius: "var(--radius-lg)",
        background: "var(--bg-cream)",
        border: "1px solid var(--border-soft)",
      }}
    >
      <div
        style={{
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          marginBottom: 12,
        }}
      >
        <strong style={{ fontSize: "0.92rem" }}>Post-Visit Feedback</strong>
        <button
          type="button"
          className="btn btn-soft btn-sm"
          onClick={() => setOpen(false)}
        >
          Cancel
        </button>
      </div>

      <div className="form-field" style={{ marginBottom: 12 }}>
        <span className="field-label" style={{ marginBottom: 6 }}>
          Overall Visit Rating
        </span>
        <div style={{ display: "flex", gap: 6 }}>
          {[1, 2, 3, 4, 5].map((num) => (
            <button
              key={num}
              type="button"
              className={`slot-btn ${rating === num ? "selected" : ""}`}
              style={{ width: 42, padding: "7px 0" }}
              onClick={() => setRating(num)}
            >
              {num}★
            </button>
          ))}
        </div>
      </div>

      <div className="form-grid-2" style={{ gap: 12 }}>
        <div className="form-field" style={{ marginBottom: 10 }}>
          <label className="field-label" style={{ marginBottom: 5 }}>
            What did you like?
          </label>
          <input
            type="text"
            className="input"
            placeholder="e.g., Bright natural light, spacious balcony"
            value={likes}
            onChange={(e) => setLikes(e.target.value)}
          />
        </div>
        <div className="form-field" style={{ marginBottom: 10 }}>
          <label className="field-label" style={{ marginBottom: 5 }}>
            Any dislikes?
          </label>
          <input
            type="text"
            className="input"
            placeholder="e.g., Small kitchen storage, street noise"
            value={dislikes}
            onChange={(e) => setDislikes(e.target.value)}
          />
        </div>
        <div className="form-field" style={{ marginBottom: 10 }}>
          <label className="field-label" style={{ marginBottom: 5 }}>
            Concerns
          </label>
          <input
            type="text"
            className="input"
            placeholder="e.g., Parking availability, maintenance charges"
            value={concerns}
            onChange={(e) => setConcerns(e.target.value)}
          />
        </div>
        <div className="form-field" style={{ marginBottom: 10 }}>
          <label className="field-label" style={{ marginBottom: 5 }}>
            Unanswered Questions
          </label>
          <input
            type="text"
            className="input"
            placeholder="e.g., Is pet policy allowed? Move-in date?"
            value={unansweredQuestions}
            onChange={(e) => setUnansweredQuestions(e.target.value)}
          />
        </div>
      </div>

      <button
        type="submit"
        className="btn btn-primary btn-sm"
        disabled={submitting}
        style={{ marginTop: 6 }}
      >
        {submitting ? (
          <>
            <Loader2 size={14} className="spin" />
            Submitting...
          </>
        ) : (
          <>
            <CheckCircle2 size={14} />
            Submit Feedback
          </>
        )}
      </button>
    </form>
  );
}

function ReceivedEnquiryCard({ item, onUpdateStatus, updatingId, onViewPropertyInExplore }) {
  const [selectedStatus, setSelectedStatus] = useState(item.status);
  const [responseNote, setResponseNote] = useState(item.ownerResponse || "");
  const [justSaved, setJustSaved] = useState(false);

  useEffect(() => {
    setSelectedStatus(item.status);
    setResponseNote(item.ownerResponse || "");
  }, [item.status, item.ownerResponse]);

  const busy = updatingId === item._id;
  const hasVisit = Boolean(item.visitDate || item.visitTime);
  const isDirty =
    selectedStatus !== item.status || (responseNote || "") !== (item.ownerResponse || "");

  const handleSave = async (payload) => {
    await onUpdateStatus(item._id, payload);
    setJustSaved(true);
    setTimeout(() => setJustSaved(false), 2600);
  };

  const statusTone =
    item.status === "Rejected"
      ? "rejected"
      : ["Accepted", "Visit Scheduled"].includes(item.status)
      ? "accepted"
      : item.status === "Completed"
      ? "completed"
      : item.status === "Responded"
      ? "responded"
      : "pending";

  const statusLabel =
    item.status === "Rejected" && hasVisit ? "Visit Rejected" : item.status;

  const initial = String(item.name || "U").trim().charAt(0).toUpperCase();
  const createdLabel = new Date(item.createdAt).toLocaleDateString(undefined, {
    month: "short",
    day: "numeric",
    year: "numeric",
  });

  return (
    <article className={`enq-card enq-card--${statusTone}`}>
      {/* Header: Property Title + View House + Single Clean Status Badge */}
      <div className="enq-card-header">
        <div className="enq-card-title-wrap">
          <div className="enq-card-title-row">
            <h3 className="enq-card-title">{item.propertyName}</h3>
            {item.propertyId && onViewPropertyInExplore && (
              <button
                type="button"
                className="enq-view-btn"
                onClick={() => onViewPropertyInExplore(item.propertyId)}
              >
                <MapPin size={12} />
                View House ↗
              </button>
            )}
          </div>
          <div className="enq-card-subrow">
            <span className="enq-chip">{item.enquiryType}</span>
            <span className="enq-date">{createdLabel}</span>
          </div>
        </div>

        <span className={`enq-status-pill enq-status-pill--${statusTone}`}>
          <span className="enq-status-dot" />
          {statusLabel}
        </span>
      </div>

      {/* Inline Contact Strip (avatar + name, email, phone side-by-side) */}
      <div className="enq-contact-strip">
        <div className="enq-contact-person">
          <span className="enq-avatar">{initial}</span>
          <span className="enq-contact-name">{item.name}</span>
        </div>
        {item.email && (
          <a href={`mailto:${item.email}`} className="enq-contact-item">
            <Mail size={13} />
            <span>{item.email}</span>
          </a>
        )}
        {item.phone && (
          <a href={`tel:${String(item.phone).replace(/\s+/g, "")}`} className="enq-contact-item">
            <Phone size={13} />
            <span>{item.phone}</span>
          </a>
        )}
      </div>

      {/* Requested Visit Banner (if applicable) */}
      {hasVisit && (
        <div className="enq-visit-banner">
          <Calendar size={14} />
          <span>
            Requested Visit: <strong>{item.visitDate || "Flexible date"}</strong>
            {item.visitTime ? ` · ${item.visitTime}` : ""}
          </span>
        </div>
      )}

      {/* Customer Message Quote */}
      <div className="enq-message">{item.message}</div>

      {/* Saved Owner Reply (if any) */}
      {item.ownerResponse && (
        <div className="enq-owner-reply">
          <span className="enq-owner-reply-label">Your Reply</span>
          <p>{item.ownerResponse}</p>
        </div>
      )}

      <FeedbackIntelligenceSummary feedback={item.postVisitFeedback} />

      {/* Clean Compact Status & Reply Controls */}
      <div className="enq-actions-panel">
        <div className="enq-actions-fields">
          <div className="enq-field">
            <label className="enq-field-label">Update Status</label>
            <select
              className="select enq-control"
              value={selectedStatus}
              onChange={(e) => setSelectedStatus(e.target.value)}
            >
              {ALL_STATUSES.map((st) => (
                <option key={st} value={st}>
                  {st}
                </option>
              ))}
            </select>
          </div>
          <div className="enq-field">
            <label className="enq-field-label">Reply Note (Optional)</label>
            <input
              type="text"
              className="input enq-control"
              placeholder="e.g., Visit confirmed! See you at the lobby."
              value={responseNote}
              onChange={(e) => setResponseNote(e.target.value)}
            />
          </div>
        </div>

        <div className="enq-actions-bar">
          <div className="enq-quick-actions">
            {hasVisit && ["Pending", "Responded"].includes(item.status) && (
              <>
                <button
                  type="button"
                  className="btn btn-primary btn-sm"
                  disabled={busy}
                  onClick={() =>
                    handleSave({
                      status: "Visit Scheduled",
                      ownerResponse:
                        responseNote || "Your property visit has been confirmed.",
                    })
                  }
                >
                  <Check size={14} />
                  Accept Visit
                </button>
                <button
                  type="button"
                  className="btn btn-danger btn-sm"
                  disabled={busy}
                  onClick={() =>
                    handleSave({
                      status: "Rejected",
                      ownerResponse:
                        responseNote || "Sorry, this time slot is not available.",
                    })
                  }
                >
                  <X size={14} />
                  Reject Visit
                </button>
              </>
            )}

            {["Accepted", "Visit Scheduled"].includes(item.status) && (
              <button
                type="button"
                className="btn btn-secondary btn-sm"
                disabled={busy}
                onClick={() =>
                  handleSave({
                    status: "Completed",
                    ownerResponse: responseNote || "Property visit completed. Thank you!",
                  })
                }
              >
                <CheckCircle2 size={14} />
                Mark Completed
              </button>
            )}
          </div>

          {isDirty ? (
            <button
              type="button"
              className="btn btn-primary btn-sm"
              disabled={busy}
              onClick={() =>
                handleSave({
                  status: selectedStatus,
                  ownerResponse: responseNote,
                })
              }
            >
              {busy ? (
                <Loader2 size={14} className="spin" />
              ) : (
                <CheckCircle2 size={14} />
              )}
              {busy ? "Saving..." : "Save Update"}
            </button>
          ) : justSaved ? (
            <span className="enq-status-pill enq-status-pill--accepted">
              <CheckCircle2 size={13} />
              Responded &amp; Saved
            </span>
          ) : null}
        </div>
      </div>
    </article>
  );
}

export default function EnquiriesPage({
  activeUser,
  users,
  onSwitchUser,
  showToast,
  selectedProperty: incomingProperty = null,
  onViewPropertyInExplore,
  onNotificationsChanged,
}) {
  const realRole =
    activeUser?.realRole ||
    (activeUser?.role === "owner" ? "owner" : "seeker");
  const isSeeker = realRole === "seeker" || realRole === "buyer";
  const isOwner = realRole === "owner";
  const isAdmin = realRole === "admin";
  const canReceive = isOwner || isAdmin;

  const [subTab, setSubTab] = useState(
    canReceive ? "received" : incomingProperty?.id ? "send" : "sent"
  );

  useEffect(() => {
    if (canReceive) {
      setSubTab("received");
    } else if (incomingProperty?.id) {
      setSubTab("send");
    } else if (subTab === "received") {
      setSubTab("sent");
    }
  }, [canReceive, activeUser?.id, incomingProperty?.id]);
  const [properties, setProperties] = useState([]);
  const [selectedPropertyId, setSelectedPropertyId] = useState("");

  // Form state
  const [name, setName] = useState(activeUser.name || "");
  const [email, setEmail] = useState(activeUser.email || "");
  const [phone, setPhone] = useState(activeUser.phone || "");
  const [enquiryType, setEnquiryType] = useState(ENQUIRY_TYPES[2]);
  const [message, setMessage] = useState(MESSAGE_TEMPLATES[ENQUIRY_TYPES[2]]);
  const [includeVisit, setIncludeVisit] = useState(false);
  const [visitDate, setVisitDate] = useState(TODAY_ISO);
  const [visitTime, setVisitTime] = useState(VISIT_TIME_SLOTS[1]);

  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState("");
  const [formSuccess, setFormSuccess] = useState("");

  // Dashboard lists
  const [sentEnquiries, setSentEnquiries] = useState([]);
  const [receivedEnquiries, setReceivedEnquiries] = useState([]);
  const [loadingList, setLoadingList] = useState(false);
  const [updatingId, setUpdatingId] = useState(null);

  useEffect(() => {
    setName(activeUser.name || "");
    setEmail(activeUser.email || "");
    setPhone(activeUser.phone || "");
  }, [activeUser.id]);

  // Load only the incoming explored property (no confusing random property list!)
  useEffect(() => {
    if (incomingProperty?.id) {
      setProperties([incomingProperty]);
      setSelectedPropertyId(incomingProperty.id);
    } else {
      setProperties([]);
      setSelectedPropertyId("");
    }
  }, [incomingProperty?.id]);

  const loadEnquiries = async () => {
    setLoadingList(true);
    try {
      if (canReceive) {
        const recvRes = await api.getReceivedEnquiries(activeUser);
        setReceivedEnquiries(recvRes.data || []);
        setSentEnquiries([]);
      } else {
        const sentRes = await api.getSentEnquiries(activeUser);
        setSentEnquiries(sentRes.data || []);
        setReceivedEnquiries([]);
      }
    } catch (err) {
      showToast(err.message || "Unable to load enquiries.", "error");
    } finally {
      setLoadingList(false);
    }
  };

  useEffect(() => {
    loadEnquiries();
  }, [activeUser.id]);

  const handleEnquiryTypeChange = (nextType) => {
    setEnquiryType(nextType);
    setMessage(MESSAGE_TEMPLATES[nextType] || "");
    if (nextType === "I want to visit the property.") {
      setIncludeVisit(true);
    }
  };

  const selectedProperty =
    properties.find((p) => p.id === selectedPropertyId) ||
    properties[0] ||
    null;

  const existingEnquiry = selectedProperty
    ? sentEnquiries.find(
        (enq) =>
          String(enq.propertyId) === String(selectedProperty.id) &&
          !["Rejected", "Cancelled", "Completed"].includes(enq.status)
      )
    : null;

  const handleSubmit = async (e) => {
    e.preventDefault();
    setFormError("");
    setFormSuccess("");

    if (!selectedProperty) {
      setFormError("Please select a property before sending your enquiry.");
      return;
    }

    const wantsVisit =
      includeVisit || enquiryType === "I want to visit the property.";

    setSubmitting(true);
    try {
      const payload = {
        name: name.trim(),
        email: email.trim(),
        phone: phone.trim(),
        enquiryType,
        message: message.trim(),
        propertyName: selectedProperty.name,
        recipientId: selectedProperty.ownerId,
        visitDate: wantsVisit ? visitDate : "",
        visitTime: wantsVisit ? visitTime : "",
      };

      const res = await api.createEnquiry(
        selectedProperty.id,
        payload,
        activeUser,
      );
      setFormSuccess(res.message || "Enquiry sent successfully!");
      showToast(res.message || "Enquiry sent!", "success");
      await loadEnquiries();
      if (onNotificationsChanged) onNotificationsChanged();
    } catch (err) {
      setFormError(
        err.message || "Could not send enquiry. Please check your details.",
      );
      showToast(err.message || "Submission failed.", "error");
    } finally {
      setSubmitting(false);
    }
  };

  const handleUpdateStatus = async (id, payload) => {
    setUpdatingId(id);
    try {
      const res = await api.updateEnquiryStatus(id, payload, activeUser);
      showToast(res.message || "Enquiry updated.", "success");
      await loadEnquiries();
      if (onNotificationsChanged) onNotificationsChanged();
    } catch (err) {
      showToast(err.message || "Unable to update status.", "error");
    } finally {
      setUpdatingId(null);
    }
  };

  const handleSubmitFeedback = async (id, payload) => {
    setUpdatingId(id);
    try {
      const res = await api.submitPostVisitFeedback(id, payload, activeUser);
      showToast(res.message || "Post-visit feedback saved.", "success");
      await loadEnquiries();
      if (onNotificationsChanged) onNotificationsChanged();
    } catch (err) {
      showToast(err.message || "Could not submit feedback.", "error");
    } finally {
      setUpdatingId(null);
    }
  };

  const wantsVisit =
    includeVisit || enquiryType === "I want to visit the property.";

  return (
    <div className="fade-up">
      <div className="page-hero" style={{ marginBottom: 32 }}>
        <div className="eyebrow">
          <MessageSquare size={13} />
          Property Enquiries &amp; Visits
        </div>
        <h1 className="display-title">Connect With Property Owners</h1>
        <p className="display-subtitle">
          Send an enquiry, request a property visit, and track every response
          effortlessly in one calm workspace.
        </p>
      </div>

      {/* Sub-navigation + Strict Role-Based Access */}
      <div className="subtabs-row">
        <div className="segmented-tabs" role="tablist">
          {isSeeker && (
            <>
              <button
                type="button"
                role="tab"
                aria-selected={subTab === "send"}
                className={subTab === "send" ? "active" : ""}
                onClick={() => setSubTab("send")}
              >
                <Send size={15} />
                Send Enquiry
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={subTab === "sent"}
                className={subTab === "sent" ? "active" : ""}
                onClick={() => setSubTab("sent")}
              >
                <MessageSquare size={15} />
                My Sent Enquiries
              </button>
            </>
          )}
          {canReceive && (
            <button
              type="button"
              role="tab"
              aria-selected={subTab === "received"}
              className={subTab === "received" ? "active" : ""}
              onClick={() => setSubTab("received")}
            >
              <Inbox size={15} />
              {isAdmin ? "All Customer Enquiries" : "Received Enquiries"}
            </button>
          )}
        </div>

        <div className="persona-pill" style={{ gap: 8, padding: "8px 14px" }}>
          <User size={14} style={{ color: "#1d5b8c" }} />
          <strong style={{ color: "#0f172a", fontSize: "0.84rem" }}>
            {activeUser?.name}
          </strong>
          <span
            style={{
              background: isAdmin
                ? "#fff7ed"
                : isOwner
                ? "#e6f1fa"
                : "#f1f5f9",
              color: isAdmin ? "#ea580c" : isOwner ? "#1d5b8c" : "#475569",
              borderRadius: 999,
              padding: "2px 10px",
              fontSize: "0.72rem",
              fontWeight: 700,
            }}
          >
            {isAdmin ? "Admin" : isOwner ? "Owner" : "Customer"}
          </span>
        </div>
      </div>

      {/* SEND ENQUIRY & VISIT REQUEST (Customers / Seekers only) */}
      {isSeeker && subTab === "send" && (
        !selectedProperty ? (
          <div className="empty-state" style={{ maxWidth: 640, margin: "0 auto" }}>
            <div className="empty-icon">
              <MapPin size={26} />
            </div>
            <h3>Select a House on Explore First</h3>
            <p>
              Browse any home on Explore, open its details, and click{" "}
              <strong>Send Enquiry / Book Visit</strong> — it will appear right here automatically.
            </p>
            <button
              type="button"
              className="btn btn-primary"
              onClick={() => onViewPropertyInExplore?.("")}
            >
              Browse Homes on Explore ↗
            </button>
          </div>
        ) : (
        <div className="enquiry-layout" style={{ gridTemplateColumns: "minmax(260px, 340px) minmax(0, 1fr)" }}>
          <div className="step-card" style={{ padding: 20, height: "fit-content" }}>
            <div className="step-label" style={{ marginBottom: 8 }}>
              Your Selected House
            </div>
            <img
              src={selectedProperty.image || "/images/nestview-3d-backdrop.jpg"}
              alt={selectedProperty.name}
              style={{
                width: "100%",
                height: 185,
                objectFit: "cover",
                borderRadius: 16,
                marginBottom: 14,
              }}
            />
            <h2 className="step-title" style={{ fontSize: "1.35rem", marginBottom: 6 }}>
              {selectedProperty.name}
            </h2>
            <p className="step-desc" style={{ marginBottom: 8, display: "flex", alignItems: "center", gap: 5 }}>
              <MapPin size={14} style={{ flexShrink: 0 }} />
              {selectedProperty.location}
            </p>
            {selectedProperty.priceLabel && (
              <div style={{ fontSize: "1.15rem", fontWeight: 800, color: "#0284c7", marginBottom: 14 }}>
                {selectedProperty.priceLabel}
              </div>
            )}
            {onViewPropertyInExplore && (
              <button
                type="button"
                className="btn btn-secondary btn-sm"
                style={{ width: "100%", justifyContent: "center" }}
                onClick={() => onViewPropertyInExplore(selectedProperty.id)}
              >
                <MapPin size={14} />
                View Full Details on Explore ↗
              </button>
            )}
          </div>

          <form className="step-card" onSubmit={handleSubmit}>
            <div className="step-label" style={{ marginBottom: 6 }}>
              Direct Message
            </div>
            <h2
              className="step-title"
              style={{ fontSize: "1.75rem", marginBottom: 6 }}
            >
              {selectedProperty
                ? `Enquire About ${selectedProperty.name}`
                : "Property Enquiry Form"}
            </h2>
            <p className="step-desc" style={{ marginBottom: 22 }}>
              Fill in your contact details and edit the suggested message
              however you like.
            </p>

            {formError && <div className="alert alert-error">{formError}</div>}
            {formSuccess && (
              <div className="alert alert-success">
                <CheckCircle2
                  size={18}
                  style={{ flexShrink: 0, marginTop: 2 }}
                />
                <div>
                  <strong>{formSuccess}</strong>{" "}
                  <button
                    type="button"
                    onClick={() => setSubTab("sent")}
                    style={{
                      background: "none",
                      border: "none",
                      color: "inherit",
                      textDecoration: "underline",
                      fontWeight: 600,
                      padding: 0,
                    }}
                  >
                    View My Sent Enquiries
                  </button>
                </div>
              </div>
            )}

            <div className="form-grid-2">
              <div className="form-field">
                <label htmlFor="enq-name" className="field-label">
                  Full Name
                </label>
                <input
                  id="enq-name"
                  type="text"
                  className="input"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Enter your name"
                />
              </div>

              <div className="form-field">
                <label htmlFor="enq-phone" className="field-label">
                  Phone Number
                </label>
                <input
                  id="enq-phone"
                  type="tel"
                  className="input"
                  required
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="+91 98765 43210"
                />
              </div>
            </div>

            <div className="form-field">
              <label htmlFor="enq-email" className="field-label">
                Email Address
              </label>
              <input
                id="enq-email"
                type="email"
                className="input"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@example.com"
              />
            </div>

            <div className="form-field">
              <label htmlFor="enq-type" className="field-label">
                Enquiry Type
              </label>
              <select
                id="enq-type"
                className="select"
                value={enquiryType}
                onChange={(e) => handleEnquiryTypeChange(e.target.value)}
              >
                {ENQUIRY_TYPES.map((type) => (
                  <option key={type} value={type}>
                    {type}
                  </option>
                ))}
              </select>
            </div>

            <div className="form-field">
              <label htmlFor="enq-message" className="field-label">
                Message
              </label>
              <textarea
                id="enq-message"
                className="textarea"
                required
                value={message}
                onChange={(e) => setMessage(e.target.value)}
                placeholder="Hello, I am interested in this property. Could you please provide more details?"
              />
            </div>

            {/* Property Visit Request Section */}
            <div
              style={{
                background: "var(--bg-cream)",
                border: "1px solid var(--border-soft)",
                borderRadius: "var(--radius-lg)",
                padding: 18,
                marginBottom: 22,
              }}
            >
              <label
                style={{
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "space-between",
                  cursor: "pointer",
                  fontWeight: 600,
                  fontSize: "0.92rem",
                }}
              >
                <span
                  style={{
                    display: "inline-flex",
                    alignItems: "center",
                    gap: 8,
                  }}
                >
                  <Calendar
                    size={17}
                    style={{ color: "var(--accent-bronze)" }}
                  />
                  Request a Property Visit
                </span>
                <input
                  type="checkbox"
                  checked={wantsVisit}
                  disabled={enquiryType === "I want to visit the property."}
                  onChange={(e) => setIncludeVisit(e.target.checked)}
                />
              </label>

              {wantsVisit && (
                <div style={{ marginTop: 16 }}>
                  <div className="form-field">
                    <label htmlFor="visit-date" className="field-label">
                      Preferred Visit Date
                    </label>
                    <input
                      id="visit-date"
                      type="date"
                      className="input"
                      min={TODAY_ISO}
                      value={visitDate}
                      onChange={(e) => setVisitDate(e.target.value)}
                      required={wantsVisit}
                    />
                  </div>

                  <div>
                    <span className="field-label">Preferred Time</span>
                    <div className="time-slots-grid">
                      {VISIT_TIME_SLOTS.map((slot) => (
                        <button
                          key={slot}
                          type="button"
                          className={`slot-btn ${visitTime === slot ? "selected" : ""}`}
                          onClick={() => setVisitTime(slot)}
                        >
                          <Clock
                            size={12}
                            style={{ verticalAlign: -1, marginRight: 4 }}
                          />
                          {slot}
                        </button>
                      ))}
                    </div>
                  </div>
                </div>
              )}
            </div>

            {existingEnquiry && (
              <div
                className="alert alert-info"
                style={{
                  marginBottom: 14,
                  alignItems: "center",
                  justifyContent: "space-between",
                  flexWrap: "wrap",
                  gap: 10,
                }}
              >
                <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                  <CheckCircle2 size={17} style={{ flexShrink: 0, color: "#0284c7" }} />
                  <span>
                    <strong>Already sent!</strong> You enquired about this property (Status:{" "}
                    <strong>{existingEnquiry.status}</strong>).
                  </span>
                </div>
                <button
                  type="button"
                  className="btn btn-secondary btn-sm"
                  onClick={() => setSubTab("sent")}
                >
                  View in My Sent Enquiries
                </button>
              </div>
            )}

            <button
              type="submit"
              className="btn btn-primary"
              style={{
                width: "100%",
                padding: "14px 24px",
                fontSize: "0.96rem",
              }}
              disabled={submitting || Boolean(existingEnquiry)}
            >
              {submitting ? (
                <>
                  <Loader2 size={18} className="spin" />
                  Sending Enquiry...
                </>
              ) : existingEnquiry ? (
                <>
                  <Check size={17} />
                  Already Sent ({existingEnquiry.status})
                </>
              ) : (
                <>
                  <Send size={17} />
                  Send Enquiry
                </>
              )}
            </button>
          </form>
        </div>
        )
      )}

      {/* MY SENT ENQUIRIES (Customers / Seekers only) */}
      {isSeeker && subTab === "sent" && (
        <div>
          {loadingList ? (
            <div className="generating-panel">
              <Loader2
                size={26}
                className="spin"
                style={{ color: "var(--accent-bronze)" }}
              />
              <p className="step-desc" style={{ marginTop: 10 }}>
                Loading sent enquiries...
              </p>
            </div>
          ) : sentEnquiries.length === 0 ? (
            <div className="empty-state">
              <div className="empty-icon">
                <Send size={24} />
              </div>
              <h3>No Sent Enquiries Yet</h3>
              <p>
                Once you send an enquiry or visit request, you can track its
                status and owner reply right here.
              </p>
              <button
                type="button"
                className="btn btn-primary"
                onClick={() => setSubTab("send")}
              >
                Send Your First Enquiry
              </button>
            </div>
          ) : (
            <div className="enquiry-list">
              {sentEnquiries.map((item) => (
                <article key={item._id} className="enquiry-item-card">
                  <div className="enquiry-card-head">
                    <div>
                      <h3 className="enquiry-card-title" style={{ display: "flex", alignItems: "center", gap: 8, flexWrap: "wrap" }}>
                        <span>{item.propertyName}</span>
                        {item.propertyId && onViewPropertyInExplore && (
                          <button
                            type="button"
                            className="btn btn-soft btn-sm"
                            style={{ padding: "3px 10px", fontSize: "0.72rem" }}
                            onClick={() => onViewPropertyInExplore(item.propertyId)}
                          >
                            <MapPin size={12} /> View House ↗
                          </button>
                        )}
                      </h3>
                      <div className="enquiry-card-meta">
                        {item.propertyLocation && (
                          <span>
                            <MapPin
                              size={13}
                              style={{ verticalAlign: -2, marginRight: 3 }}
                            />
                            {item.propertyLocation}
                          </span>
                        )}
                        <span>
                          Sent{" "}
                          {new Date(item.createdAt).toLocaleDateString(
                            undefined,
                            {
                              month: "short",
                              day: "numeric",
                              year: "numeric",
                            },
                          )}
                        </span>
                        <span>{item.enquiryType}</span>
                      </div>
                    </div>
                    <StatusBadge status={item.status} />
                  </div>

                  {(item.visitDate || item.visitTime) && (
                    <div className="enquiry-visit-chip">
                      <Calendar size={14} />
                      Visit Request: {item.visitDate || "Flexible"}
                      {item.visitTime ? ` · ${item.visitTime}` : ""}
                    </div>
                  )}

                  <div className="enquiry-message-box">{item.message}</div>

                  {item.ownerResponse && (
                    <div
                      className="alert alert-info"
                      style={{ marginBottom: 12 }}
                    >
                      <MessageSquare
                        size={16}
                        style={{ flexShrink: 0, marginTop: 2 }}
                      />
                      <div>
                        <strong>Owner Response:</strong> {item.ownerResponse}
                      </div>
                    </div>
                  )}

                  <PostVisitFeedbackForm
                    item={item}
                    onSubmitFeedback={handleSubmitFeedback}
                    submitting={updatingId === item._id}
                  />

                  <div className="owner-contact-row">
                    <span>
                      <User size={14} />
                      Owner:{" "}
                      <strong>
                        {item.ownerInfo?.name || "Property Owner"}
                      </strong>
                    </span>
                    {item.ownerInfo?.contactShared ? (
                      <>
                        {item.ownerInfo.email && (
                          <span>
                            <Mail size={14} />
                            {item.ownerInfo.email}
                          </span>
                        )}
                        {item.ownerInfo.phone && (
                          <span>
                            <Phone size={14} />
                            {item.ownerInfo.phone}
                          </span>
                        )}
                      </>
                    ) : (
                      <span style={{ color: "var(--ink-muted)" }}>
                        Owner contact details unlock once the owner responds or
                        accepts your request.
                      </span>
                    )}

                    {["Pending", "Viewed"].includes(item.status) && (
                      <button
                        type="button"
                        className="btn btn-soft btn-sm"
                        style={{ marginLeft: "auto" }}
                        disabled={updatingId === item._id}
                        onClick={() =>
                          handleUpdateStatus(item._id, { status: "Cancelled" })
                        }
                      >
                        Cancel Enquiry
                      </button>
                    )}
                  </div>
                </article>
              ))}
            </div>
          )}
        </div>
      )}

      {/* RECEIVED ENQUIRIES (Owners & Admins only) */}
      {canReceive && subTab === "received" && (
        <div>
          {loadingList ? (
            <div className="generating-panel">
              <Loader2
                size={26}
                className="spin"
                style={{ color: "var(--accent-bronze)" }}
              />
              <p className="step-desc" style={{ marginTop: 10 }}>
                Loading received enquiries...
              </p>
            </div>
          ) : receivedEnquiries.length === 0 ? (
            <div className="empty-state">
              <div className="empty-icon">
                <Inbox size={24} />
              </div>
              <h3>No Received Enquiries Yet</h3>
              <p>
                New enquiries and visit requests sent for your properties will appear here automatically.
              </p>
              {activeUser.role === "buyer" && (
                <button
                  type="button"
                  className="btn btn-secondary"
                  onClick={() => onSwitchUser("owner-demo-1")}
                >
                  Switch to Owner View
                </button>
              )}
            </div>
          ) : (
            <div className="enquiry-list">
              {receivedEnquiries.map((item) => (
                <ReceivedEnquiryCard
                  key={item._id}
                  item={item}
                  onUpdateStatus={handleUpdateStatus}
                  updatingId={updatingId}
                  onViewPropertyInExplore={onViewPropertyInExplore}
                />
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
