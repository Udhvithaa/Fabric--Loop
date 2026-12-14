import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import "./App.css";

const API = "http://localhost:5000/api/swaps";

function SwapRequests() {
  const navigate = useNavigate();

  const [requests, setRequests] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const [updating, setUpdating] = useState(false);
  const [activeTab, setActiveTab] = useState("incoming");

  const [editingHandover, setEditingHandover] = useState(null);
  const [handoverLocation, setHandoverLocation] = useState("");
  const [handoverDate, setHandoverDate] = useState("");

  const token = localStorage.getItem("token");

  let currentUser = null;

  try {
    currentUser = JSON.parse(
      localStorage.getItem("user") || "null"
    );
  } catch {
    currentUser = null;
  }

  const currentUserId =
    currentUser?._id || currentUser?.id;

  const getId = (value) => value?._id || value;

  const formatDate = (date) =>
    date
      ? new Date(date).toLocaleString("en-IN")
      : "Not arranged";

  const fetchRequests = async () => {
    setLoading(true);
    setError("");

    try {
      const response = await fetch(API, {
        headers: {
          Authorization: `Bearer ${token}`
        }
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(
          data.message || "Could not load swap requests."
        );
      }

      setRequests(data);

    } catch (err) {
      setError(err.message);

    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (!token || !currentUserId) {
      navigate("/login");
      return;
    }

    fetchRequests();
  }, [token, currentUserId, navigate]);

  const incomingRequests = requests.filter(
    (request) =>
      getId(request.requestedClothing?.owner) === currentUserId
  );

  const outgoingRequests = requests.filter(
    (request) =>
      getId(request.requester) === currentUserId
  );

  const displayedRequests =
    activeTab === "incoming"
      ? incomingRequests
      : outgoingRequests;

  const performAction = async (
    id,
    endpoint = "",
    body = {}
  ) => {
    if (updating) return false;

    setUpdating(true);
    setError("");
    setMessage("");

    try {
      const response = await fetch(
        `${API}/${id}${endpoint}`,
        {
          method: "PATCH",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${token}`
          },
          body: JSON.stringify(body)
        }
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(
          data.message || "Could not update swap."
        );
      }

      setMessage(data.message);

      await fetchRequests();

      return true;

    } catch (err) {
      setError(err.message);
      return false;

    } finally {
      setUpdating(false);
    }
  };

  const openHandover = (request) => {
    setEditingHandover(request._id);
    setHandoverLocation(request.handoverLocation || "");

    if (request.handoverDate) {
      const date = new Date(request.handoverDate);

      const localDate = new Date(
        date.getTime() -
        date.getTimezoneOffset() * 60000
      );

      setHandoverDate(
        localDate.toISOString().slice(0, 16)
      );

    } else {
      setHandoverDate("");
    }
  };

  const saveHandover = async (e, id) => {
    e.preventDefault();

    const date = new Date(handoverDate);

    if (
      !handoverLocation.trim() ||
      Number.isNaN(date.getTime()) ||
      date <= new Date()
    ) {
      setError("Enter a location and future date and time.");
      return;
    }

    const success = await performAction(
      id,
      "/handover",
      {
        handoverLocation: handoverLocation.trim(),
        handoverDate: date.toISOString()
      }
    );

    if (success) {
      setEditingHandover(null);
    }
  };

  const confirmSwap = (id) => {
    if (
      window.confirm(
        "Have you handed over your clothing and received the other clothing?"
      )
    ) {
      performAction(id, "/confirm");
    }
  };

  const cancelSwap = (id) => {
    if (
      window.confirm(
        "Are you sure you want to cancel this swap?"
      )
    ) {
      performAction(id, "/cancel");
    }
  };

  const renderClothing = (item, label) => (
    <div className="swap-exchange-item">

      {item?.imageUrl ? (
        <img src={item.imageUrl} alt={item.title} />
      ) : (
        <div className="swap-image-placeholder">
          ♻
        </div>
      )}

      <small>{label}</small>

      <h4>{item?.title || "Clothing item"}</h4>

      <p>
        Size: {item?.size || "—"}
      </p>

      <p>{item?.condition}</p>

    </div>
  );

  return (
    <main className="dr-page swap-requests-page">

      <nav className="dr-nav">

        <Link to="/" className="donate-logo">
          FABRIC<span>LOOP.</span>
        </Link>

        <div className="dr-nav-links">
          <Link to="/">Home</Link>
          <Link to="/browse">Explore ↗</Link>
          <Link to="/swap">List a Swap</Link>
        </div>

      </nav>

      <section className="dr-heading">

        <span className="dr-label">
          THE CIRCULAR WARDROBE
        </span>

        <h1>Swap <em>Requests.</em></h1>

        <p>
          Exchange pre-loved clothes and discover
          new possibilities.
        </p>

      </section>

      <div className="dr-stats">

        <div className="dr-stat">
          <h2>{incomingRequests.length}</h2>
          <p>Incoming Requests</p>
        </div>

        <div className="dr-stat">
          <h2>{outgoingRequests.length}</h2>
          <p>Outgoing Requests</p>
        </div>

        <div className="dr-stat">
          <h2>
            {requests.filter(
              (r) => r.status === "Pending"
            ).length}
          </h2>
          <p>Pending</p>
        </div>

        <div className="dr-stat">
          <h2>
            {requests.filter(
              (r) => r.status === "Completed"
            ).length}
          </h2>
          <p>Completed</p>
        </div>

      </div>

      <div className="dr-tabs">

        <button
          className={activeTab === "incoming" ? "active" : ""}
          onClick={() => setActiveTab("incoming")}
        >
          Incoming ({incomingRequests.length})
        </button>

        <button
          className={activeTab === "outgoing" ? "active" : ""}
          onClick={() => setActiveTab("outgoing")}
        >
          Outgoing ({outgoingRequests.length})
        </button>

        <button
          className="dr-refresh"
          onClick={fetchRequests}
          disabled={loading || updating}
        >
          Refresh ↻
        </button>

      </div>

      {error && <p className="dr-error">{error}</p>}

      {message && (
        <p className="dr-success">{message}</p>
      )}

      {loading && (
        <p className="dr-empty">
          Loading swap requests...
        </p>
      )}

      {!loading &&
        !error &&
        displayedRequests.length === 0 && (
          <div className="dr-empty">

            <h2>No swap requests yet.</h2>

            <p>
              Your clothing exchange requests
              will appear here.
            </p>

            <Link to="/browse">
              Explore Clothes ↗
            </Link>

          </div>
        )}

      <div className="dr-grid">

        {!loading && displayedRequests.map((request) => {

          const isOwner =
            getId(request.requestedClothing?.owner) ===
            currentUserId;

          const handoverArranged =
            request.handoverLocation &&
            request.handoverDate;

          const timeReached =
            handoverArranged &&
            new Date(request.handoverDate).getTime() <=
              Date.now();

          const myConfirmed = isOwner
            ? request.ownerConfirmed
            : request.requesterConfirmed;

          const canCancel =
            !request.ownerConfirmed &&
            !request.requesterConfirmed;

          return (
            <article
              className="dr-card"
              key={request._id}
            >

              <span
                className={`dr-status ${request.status.toLowerCase()}`}
              >
                {request.status}
              </span>

              <h3>
                {isOwner
                  ? `Request from ${request.requester?.name || "Fabric Loop user"}`
                  : "Your swap request"}
              </h3>

              <div className="swap-exchange">

                {renderClothing(
                  isOwner
                    ? request.requestedClothing
                    : request.offeredClothing,
                  "YOU GIVE"
                )}

                <div className="swap-exchange-arrow">
                  ↔
                </div>

                {renderClothing(
                  isOwner
                    ? request.offeredClothing
                    : request.requestedClothing,
                  "YOU RECEIVE"
                )}

              </div>

              <p>
                Requested: {formatDate(request.createdAt)}
              </p>

              {/* PENDING */}

              {request.status === "Pending" && (
                <>
                  {isOwner ? (
                    <div className="dr-actions">

                      <button
                        className="dr-accept-btn"
                        disabled={updating}
                        onClick={() =>
                          performAction(
                            request._id,
                            "",
                            { status: "Accepted" }
                          )
                        }
                      >
                        Accept Swap
                      </button>

                      <button
                        className="dr-reject-btn"
                        disabled={updating}
                        onClick={() =>
                          performAction(
                            request._id,
                            "",
                            { status: "Rejected" }
                          )
                        }
                      >
                        Decline
                      </button>

                    </div>
                  ) : (
                    <>

                      <p className="dr-waiting">
                        Waiting for the clothing owner to respond.
                      </p>

                      <button
                        className="dr-cancel-btn"
                        disabled={updating}
                        onClick={() => cancelSwap(request._id)}
                      >
                        Cancel Request
                      </button>

                    </>
                  )}
                </>
              )}

              {/* ACCEPTED */}

              {request.status === "Accepted" && (
                <div className="dr-handover">

                  <h3>Swap Handover</h3>

                  {handoverArranged ? (
                    <div className="dr-handover-details">

                      <p>
                        <strong>Location:</strong>{" "}
                        {request.handoverLocation}
                      </p>

                      <p>
                        <strong>Date & Time:</strong>{" "}
                        {formatDate(request.handoverDate)}
                      </p>

                    </div>
                  ) : (
                    <p className="dr-waiting">
                      {isOwner
                        ? "Arrange a convenient meeting."
                        : "Waiting for handover details."}
                    </p>
                  )}

                  {isOwner &&
                    canCancel &&
                    editingHandover !== request._id && (
                      <button
                        className="dr-handover-btn"
                        disabled={updating}
                        onClick={() => openHandover(request)}
                      >
                        {handoverArranged
                          ? "Edit Handover"
                          : "Arrange Handover"}
                      </button>
                    )}

                  {isOwner &&
                    canCancel &&
                    editingHandover === request._id && (
                      <form
                        className="dr-handover-form"
                        onSubmit={(e) =>
                          saveHandover(e, request._id)
                        }
                      >

                        <label>Handover Location</label>

                        <input
                          type="text"
                          placeholder="e.g. College Main Gate"
                          value={handoverLocation}
                          onChange={(e) =>
                            setHandoverLocation(e.target.value)
                          }
                          required
                          maxLength={300}
                          disabled={updating}
                        />

                        <label>Date and Time</label>

                        <input
                          type="datetime-local"
                          value={handoverDate}
                          onChange={(e) =>
                            setHandoverDate(e.target.value)
                          }
                          required
                          disabled={updating}
                        />

                        <button
                          type="submit"
                          className="dr-handover-btn"
                          disabled={updating}
                        >
                          Save Handover
                        </button>

                        <button
                          type="button"
                          className="dr-cancel-btn"
                          disabled={updating}
                          onClick={() =>
                            setEditingHandover(null)
                          }
                        >
                          Close
                        </button>

                      </form>
                    )}

                  {handoverArranged && (
                    <div className="dr-confirmation">

                      <h3>Confirm Clothing Exchange</h3>

                      <p>
                        Owner:{" "}
                        {request.ownerConfirmed
                          ? "✓ Confirmed"
                          : "Pending"}
                      </p>

                      <p>
                        Requester:{" "}
                        {request.requesterConfirmed
                          ? "✓ Confirmed"
                          : "Pending"}
                      </p>

                      {myConfirmed ? (
                        <p className="dr-confirmed">
                          ✓ Your confirmation is saved.
                        </p>
                      ) : (
                        <button
                          className="dr-confirm-btn"
                          disabled={updating || !timeReached}
                          onClick={() =>
                            confirmSwap(request._id)
                          }
                        >
                          Confirm Exchange
                        </button>
                      )}

                      {!timeReached && (
                        <p className="dr-waiting">
                          Confirmation opens at the scheduled
                          handover time. Refresh when it is time.
                        </p>
                      )}

                    </div>
                  )}

                  {canCancel && (
                    <button
                      className="dr-cancel-btn"
                      disabled={updating}
                      onClick={() => cancelSwap(request._id)}
                    >
                      Cancel Swap
                    </button>
                  )}

                </div>
              )}

              {/* COMPLETED */}

              {request.status === "Completed" && (
                <div className="dr-completed-box">

                  <h3>✓ Swap Completed</h3>

                  <p>
                    Both users confirmed the clothing exchange.
                  </p>

                  <p>
                    Completed: {formatDate(request.completedAt)}
                  </p>

                </div>
              )}

              {/* REJECTED */}

              {request.status === "Rejected" && (
                <p className="dr-waiting">
                  This swap was declined or another
                  request was accepted.
                </p>
              )}

              {/* CANCELLED */}

              {request.status === "Cancelled" && (
                <p className="dr-waiting">
                  {request.requestedClothing?.status === "Withdrawn" ||
                  request.offeredClothing?.status === "Withdrawn"
                    ? "This request was cancelled because a listing was deleted."
                    : "This swap request has been cancelled."}
                </p>
              )}

            </article>
          );
        })}

      </div>

      <footer className="dr-footer">
        © 2026 Fabric Loop · Built for a circular future.
      </footer>

    </main>
  );
}

export default SwapRequests;