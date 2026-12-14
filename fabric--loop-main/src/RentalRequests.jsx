import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import "./App.css";

const API = "http://localhost:5000/api/rentals";

function RentalRequests() {
  const navigate = useNavigate();

  const [requests, setRequests] = useState([]);
  const [activeTab, setActiveTab] = useState("incoming");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const [updating, setUpdating] = useState(false);

  const [editingHandover, setEditingHandover] = useState(null);
  const [handoverLocation, setHandoverLocation] = useState("");
  const [handoverDate, setHandoverDate] = useState("");

  const token = localStorage.getItem("token");

  let user = null;

  try {
    user = JSON.parse(localStorage.getItem("user") || "null");
  } catch {
    user = null;
  }

  const userId = user?._id || user?.id;

  const getId = (person) =>
    person?._id || person;

  const fetchRequests = async () => {
    try {
      setError("");

      const response = await fetch(API, {
        headers: {
          Authorization: `Bearer ${token}`
        }
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(
          data.message || "Unable to load rental requests."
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
    if (!token || !userId) {
      navigate("/login");
      return;
    }

    fetchRequests();
  }, [token, userId, navigate]);

  const incoming = requests.filter(
    (request) => getId(request.owner) === userId
  );

  const outgoing = requests.filter(
    (request) => getId(request.renter) === userId
  );

  const displayedRequests =
    activeTab === "incoming" ? incoming : outgoing;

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
          data.message || "Unable to update rental."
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

      date.setMinutes(
        date.getMinutes() - date.getTimezoneOffset()
      );

      setHandoverDate(date.toISOString().slice(0, 16));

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
      setError("Enter a location and future handover date.");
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

  const confirmAction = (id, action, question) => {
    if (window.confirm(question)) {
      performAction(id, "/confirm", { action });
    }
  };

  const cancelRental = (id) => {
    if (window.confirm("Cancel this rental request?")) {
      performAction(id, "/cancel");
    }
  };

  const formatDate = (value) =>
    value
      ? new Date(value).toLocaleDateString("en-IN", {
          day: "numeric",
          month: "short",
          year: "numeric",
          timeZone: "UTC"
        })
      : "Not scheduled";

  const formatMoney = (value) =>
    Number(value || 0).toLocaleString("en-IN", {
      style: "currency",
      currency: "INR"
    });

  const renderConfirmation = (
    request,
    isOwner,
    action,
    heading,
    ownerConfirmed,
    renterConfirmed,
    ownerLabel,
    renterLabel,
    ownerQuestion,
    renterQuestion,
    ready = true
  ) => {
    const myConfirmed = isOwner
      ? ownerConfirmed
      : renterConfirmed;

    return (
      <div className="dr-handover">
        <h3>{heading}</h3>

        <p>
          Owner: {ownerConfirmed ? "✓ Confirmed" : "Pending"}
        </p>

        <p>
          Renter: {renterConfirmed ? "✓ Confirmed" : "Pending"}
        </p>

        {myConfirmed ? (
          <p className="dr-confirmed">
            ✓ You have confirmed.
          </p>
        ) : (
          <button
            className="dr-confirm-btn"
            disabled={updating || !ready}
            onClick={() =>
              confirmAction(
                request._id,
                action,
                isOwner ? ownerQuestion : renterQuestion
              )
            }
          >
            {isOwner ? ownerLabel : renterLabel}
          </button>
        )}
      </div>
    );
  };

  return (
    <main className="dr-page">

      <nav className="dr-nav">
        <Link to="/" className="donate-logo">
          FABRIC<span>LOOP.</span>
        </Link>

        <div className="dr-nav-links">
          <Link to="/">Home</Link>
          <Link to="/browse">Explore ↗</Link>
        </div>
      </nav>

      <section className="dr-heading">
        <span className="dr-label">
          SHARE MORE. BUY LESS.
        </span>

        <h1>Rental <em>Requests.</em></h1>

        <p>
          Manage your rentals, handovers, returns
          and refundable deposits.
        </p>
      </section>

      <div className="dr-stats">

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
              (r) => ["Accepted", "Rented"].includes(r.status)
            ).length}
          </h2>
          <p>Active Rentals</p>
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
          Incoming ({incoming.length})
        </button>

        <button
          className={activeTab === "outgoing" ? "active" : ""}
          onClick={() => setActiveTab("outgoing")}
        >
          Outgoing ({outgoing.length})
        </button>

        <button
          className="dr-refresh"
          onClick={fetchRequests}
          disabled={updating}
        >
          Refresh ↻
        </button>

      </div>

      {error && <p className="dr-error">{error}</p>}

      {message && (
        <p className="dr-success">{message}</p>
      )}

      {loading && (
        <p className="dr-empty">Loading rental requests...</p>
      )}

      {!loading && displayedRequests.length === 0 && (
        <div className="dr-empty">
          <h2>No rental requests yet.</h2>
          <Link to="/browse">Explore clothing ↗</Link>
        </div>
      )}

      <div className="dr-grid">

        {displayedRequests.map((request) => {
          const isOwner =
            getId(request.owner) === userId;

          const paymentDone =
            request.ownerPaymentConfirmed &&
            request.renterPaymentConfirmed;

          const returnDone =
            request.ownerReturnConfirmed &&
            request.renterReturnConfirmed;

          const handoverReady =
            request.handoverLocation &&
            request.handoverDate;

          const handoverTimeReached =
            handoverReady &&
            new Date(request.handoverDate) <= new Date();

          const canCancel =
            !request.ownerPaymentConfirmed &&
            !request.renterPaymentConfirmed &&
            !request.ownerHandoverConfirmed &&
            !request.renterHandoverConfirmed;

          return (
            <article className="dr-card" key={request._id}>

              <div className="dr-card-top">

                {request.clothing?.imageUrl && (
                  <img
                    className="dr-image"
                    src={request.clothing.imageUrl}
                    alt={request.clothing.title}
                  />
                )}

                <div className="dr-card-info">

                  <span
                    className={
                      `dr-status ${request.status.toLowerCase()}`
                    }
                  >
                    {request.status}
                  </span>

                  <h2>
                    {request.clothing?.title || "Clothing item"}
                  </h2>

                  <p>
                    {isOwner ? "Requested by: " : "Owner: "}
                    {isOwner
                      ? request.renter?.name
                      : request.owner?.name}
                  </p>

                </div>

              </div>

              <div className="dr-reason">

                <h3>Rental Details</h3>

                <p>
                  Start: {formatDate(request.startDate)}
                </p>

                <p>
                  Return: {formatDate(request.endDate)}
                </p>

                <p>Duration: {request.rentalDays} day(s)</p>

                <p>
                  Rent per day: {formatMoney(request.pricePerDay)}
                </p>

                <p>
                  Rental charge: {formatMoney(request.rentalAmount)}
                </p>

                <p>
                  Refundable deposit:{" "}
                  {formatMoney(request.securityDeposit)}
                </p>

                <strong>
                  Total payable: {formatMoney(request.totalAmount)}
                </strong>

              </div>

              {/* PENDING REQUEST */}

              {request.status === "Pending" && (
                <div className="dr-actions">

                  {isOwner ? (
                    <>
                      <button
                        className="dr-accept-btn"
                        disabled={updating}
                        onClick={() =>
                          performAction(request._id, "", {
                            status: "Accepted"
                          })
                        }
                      >
                        Accept
                      </button>

                      <button
                        className="dr-reject-btn"
                        disabled={updating}
                        onClick={() =>
                          performAction(request._id, "", {
                            status: "Rejected"
                          })
                        }
                      >
                        Decline
                      </button>
                    </>
                  ) : (
                    <>
                      <p className="dr-waiting">
                        Waiting for owner approval.
                      </p>

                      <button
                        className="dr-cancel-btn"
                        disabled={updating}
                        onClick={() => cancelRental(request._id)}
                      >
                        Cancel Request
                      </button>
                    </>
                  )}

                </div>
              )}

              {/* ACCEPTED RENTAL */}

              {request.status === "Accepted" && (
                <>
                  <div className="dr-handover">

                    <h3>Handover Details</h3>

                    {handoverReady ? (
                      <div className="dr-handover-details">
                        <p>
                          Location: {request.handoverLocation}
                        </p>

                        <p>
                          Date & Time:{" "}
                          {new Date(
                            request.handoverDate
                          ).toLocaleString("en-IN")}
                        </p>
                      </div>
                    ) : (
                      <p>
                        Waiting for handover arrangements.
                      </p>
                    )}

                    {isOwner && canCancel && (
                      <button
                        className="dr-handover-btn"
                        disabled={updating}
                        onClick={() => openHandover(request)}
                      >
                        {handoverReady
                          ? "Edit Handover"
                          : "Arrange Handover"}
                      </button>
                    )}

                    {editingHandover === request._id && (
                      <form
                        className="dr-handover-form"
                        onSubmit={(e) =>
                          saveHandover(e, request._id)
                        }
                      >
                        <label>Meeting Location</label>

                        <input
                          value={handoverLocation}
                          onChange={(e) =>
                            setHandoverLocation(e.target.value)
                          }
                          placeholder="Enter meeting location"
                          required
                          maxLength={300}
                        />

                        <label>Date & Time</label>

                        <input
                          type="datetime-local"
                          value={handoverDate}
                          onChange={(e) =>
                            setHandoverDate(e.target.value)
                          }
                          required
                        />

                        <button
                          type="submit"
                          className="dr-accept-btn"
                          disabled={updating}
                        >
                          Save Handover
                        </button>

                        <button
                          type="button"
                          className="dr-cancel-btn"
                          onClick={() =>
                            setEditingHandover(null)
                          }
                        >
                          Close
                        </button>
                      </form>
                    )}

                  </div>

                  {handoverReady && (
                    <>
                      {!handoverTimeReached && (
                        <p>
                          Payment confirmation opens at
                          the scheduled handover time.
                          Refresh the page when it is time.
                        </p>
                      )}

                      {renderConfirmation(
                        request,
                        isOwner,
                        "payment",
                        "Payment & Security Deposit",
                        request.ownerPaymentConfirmed,
                        request.renterPaymentConfirmed,
                        "Confirm Payment Received",
                        "Confirm Payment Sent",
                        "Have you received the full rental payment and deposit?",
                        "Have you paid the full rental amount and deposit?",
                        handoverTimeReached
                      )}

                      {paymentDone &&
                        renderConfirmation(
                          request,
                          isOwner,
                          "handover",
                          "Clothing Handover",
                          request.ownerHandoverConfirmed,
                          request.renterHandoverConfirmed,
                          "Confirm Clothing Handed Over",
                          "Confirm Clothing Received",
                          "Have you physically handed over the clothing?",
                          "Have you physically received the clothing?"
                        )}
                    </>
                  )}

                  {canCancel && (
                    <button
                      className="dr-cancel-btn"
                      disabled={updating}
                      onClick={() => cancelRental(request._id)}
                    >
                      Cancel Rental
                    </button>
                  )}

                </>
              )}

              {/* ACTIVE RENTAL */}

              {request.status === "Rented" && (
                <>
                  <div className="dr-completed-box">
                    ✓ Payment and handover confirmed.

                    <p>
                      Return by: {formatDate(request.endDate)}
                    </p>
                  </div>

                  {renderConfirmation(
                    request,
                    isOwner,
                    "return",
                    "Clothing Return",
                    request.ownerReturnConfirmed,
                    request.renterReturnConfirmed,
                    "Confirm Clothing Returned to Me",
                    "Confirm I Returned the Clothing",
                    "Have you received the clothing back and checked its condition?",
                    "Have you physically returned the clothing?"
                  )}

                  {returnDone && (
                    <>
                      <p>
                        Refundable deposit:{" "}
                        <strong>
                          {formatMoney(request.securityDeposit)}
                        </strong>
                      </p>

                      {renderConfirmation(
                        request,
                        isOwner,
                        "refund",
                        "Security Deposit Refund",
                        request.ownerRefundConfirmed,
                        request.renterRefundConfirmed,
                        "Confirm Deposit Refunded",
                        "Confirm Refund Received",
                        "Have you refunded the full security deposit?",
                        "Have you received the full security deposit back?"
                      )}
                    </>
                  )}

                </>
              )}

              {/* COMPLETED RENTAL */}

              {request.status === "Completed" && (
                <div className="dr-completed-box">
                  <h3>✓ Rental Completed</h3>

                  <p>
                    Both users confirmed the return
                    and security deposit refund.
                  </p>

                  <p>
                    Completed: {formatDate(request.completedAt)}
                  </p>

                  <p>
                    Final rental cost:{" "}
                    {formatMoney(request.rentalAmount)}
                  </p>

                  <p>
                    Clothing is available for rent again.
                  </p>
                </div>
              )}

              {request.status === "Rejected" && (
                <p className="dr-waiting">
                  Rental request declined.
                </p>
              )}

              {request.status === "Cancelled" && (
                <p className="dr-waiting">
                  Rental request cancelled.
                </p>
              )}

              <small>
                Payments and refunds are confirmed by users,
                not independently verified by Fabric Loop.
              </small>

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

export default RentalRequests;