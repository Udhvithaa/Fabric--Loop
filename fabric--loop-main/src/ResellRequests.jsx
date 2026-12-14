import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import "./App.css";

const API = "http://localhost:5000/api/resells";

function ResellRequests() {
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

  const getId = (person) => person?._id || person;

  const formatMoney = (amount) =>
    Number(amount || 0).toLocaleString("en-IN", {
      style: "currency",
      currency: "INR"
    });

  const formatDate = (date) =>
    date
      ? new Date(date).toLocaleString("en-IN")
      : "Not arranged";

  // LOAD PURCHASE REQUESTS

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
          data.message || "Could not load purchase requests."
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

  const incomingRequests = requests.filter(
    (request) => getId(request.seller) === userId
  );

  const outgoingRequests = requests.filter(
    (request) => getId(request.buyer) === userId
  );

  const displayedRequests =
    activeTab === "incoming"
      ? incomingRequests
      : outgoingRequests;

  const pendingCount = requests.filter(
    (request) => request.status === "Pending"
  ).length;

  const completedCount = requests.filter(
    (request) => request.status === "Completed"
  ).length;

  // PERFORM REQUEST ACTION

  const performAction = async (
    requestId,
    endpoint = "",
    body = {}
  ) => {
    if (updating) return false;

    setUpdating(true);
    setError("");
    setMessage("");

    try {
      const response = await fetch(
        `${API}/${requestId}${endpoint}`,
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
          data.message || "Unable to update request."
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

  // ACCEPT OR DECLINE

  const updateRequest = (requestId, status) => {
    performAction(requestId, "", { status });
  };

  // HANDOVER FORM

  const openHandoverForm = (request) => {
    setEditingHandover(request._id);

    setHandoverLocation(
      request.handoverLocation || ""
    );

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

  const saveHandover = async (e, requestId) => {
    e.preventDefault();

    const date = new Date(handoverDate);

    if (
      !handoverLocation.trim() ||
      Number.isNaN(date.getTime()) ||
      date <= new Date()
    ) {
      setError(
        "Enter a location and choose a future date and time."
      );

      return;
    }

    const success = await performAction(
      requestId,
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

  // CONFIRM PAYMENT OR HANDOVER

  const confirmAction = (requestId, action, text) => {
    if (!window.confirm(text)) return;

    performAction(
      requestId,
      "/confirm",
      { action }
    );
  };

  // CANCEL PURCHASE

  const cancelRequest = (requestId) => {
    if (
      !window.confirm(
        "Are you sure you want to cancel this purchase?"
      )
    ) {
      return;
    }

    performAction(requestId, "/cancel");
  };

  return (
    <main className="dr-page resell-requests-page">

      {/* NAVBAR */}

      <nav className="dr-nav">

        <Link to="/" className="donate-logo">
          FABRIC<span>LOOP.</span>
        </Link>

        <div className="dr-nav-links">
          <Link to="/">Home</Link>
          <Link to="/browse">Explore ↗</Link>
        </div>

      </nav>

      {/* HEADING */}

      <section className="dr-heading">

        <span className="dr-label">
          THE CIRCULAR MARKETPLACE
        </span>

        <h1>
          Purchase <em>Requests.</em>
        </h1>

        <p>
          Manage your clothing sales and purchases
          in one place.
        </p>

      </section>

      {/* STATISTICS */}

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
          <h2>{pendingCount}</h2>
          <p>Pending</p>
        </div>

        <div className="dr-stat">
          <h2>{completedCount}</h2>
          <p>Completed</p>
        </div>

      </div>

      {/* TABS */}

      <div className="dr-tabs">

        <button
          className={
            activeTab === "incoming" ? "active" : ""
          }
          onClick={() => setActiveTab("incoming")}
        >
          Incoming ({incomingRequests.length})
        </button>

        <button
          className={
            activeTab === "outgoing" ? "active" : ""
          }
          onClick={() => setActiveTab("outgoing")}
        >
          Outgoing ({outgoingRequests.length})
        </button>

        <button
          className="dr-refresh"
          onClick={fetchRequests}
          disabled={updating || loading}
        >
          Refresh ↻
        </button>

      </div>

      {/* MESSAGES */}

      {error && (
        <p className="dr-error">{error}</p>
      )}

      {message && (
        <p className="dr-success">{message}</p>
      )}

      {loading && (
        <p className="dr-empty">
          Loading purchase requests...
        </p>
      )}

      {!loading &&
        !error &&
        displayedRequests.length === 0 && (
          <div className="dr-empty">

            <h2>No purchase requests yet.</h2>

            <p>
              {activeTab === "incoming"
                ? "List your clothes for sale to receive requests."
                : "Explore pre-loved clothing and find something you like."}
            </p>

            <Link
              to={
                activeTab === "incoming"
                  ? "/resell"
                  : "/browse"
              }
            >
              {activeTab === "incoming"
                ? "Sell Clothes ↗"
                : "Explore Clothes ↗"}
            </Link>

          </div>
        )}

      {/* REQUEST CARDS */}

      <div className="dr-grid">

        {!loading &&
          displayedRequests.map((request) => {

            const isSeller =
              getId(request.seller) === userId;

            const handoverArranged =
              request.handoverLocation &&
              request.handoverDate;

            const handoverTimeReached =
              handoverArranged &&
              new Date(request.handoverDate).getTime() <=
                Date.now();

            const bothPaid =
              request.sellerPaymentConfirmed &&
              request.buyerPaymentConfirmed;

            const myPaymentConfirmed = isSeller
              ? request.sellerPaymentConfirmed
              : request.buyerPaymentConfirmed;

            const myHandoverConfirmed = isSeller
              ? request.sellerHandoverConfirmed
              : request.buyerHandoverConfirmed;

            const canCancel =
              !request.sellerPaymentConfirmed &&
              !request.buyerPaymentConfirmed &&
              !request.sellerHandoverConfirmed &&
              !request.buyerHandoverConfirmed;

            return (
              <article
                className="dr-card"
                key={request._id}
              >

                {/* CLOTHING INFORMATION */}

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

                    <h3>
                      {request.clothing?.title ||
                        "Clothing item"}
                    </h3>

                    <p>
                      {isSeller ? "Buyer: " : "Seller: "}

                      <strong>
                        {isSeller
                          ? request.buyer?.name
                          : request.seller?.name}
                      </strong>
                    </p>

                    <p>
                      Size: {request.clothing?.size || "—"}
                    </p>

                    <p>
                      Requested: {formatDate(request.createdAt)}
                    </p>

                  </div>

                </div>

                {/* PRICE */}

                <div className="resell-request-price">

                  <span>Fixed Selling Price</span>

                  <h2>
                    {formatMoney(request.sellingPrice)}
                  </h2>

                </div>

                {/* PENDING REQUEST */}

                {request.status === "Pending" && (
                  <>

                    {isSeller ? (
                      <div className="dr-actions">

                        <button
                          className="dr-accept-btn"
                          disabled={updating}
                          onClick={() =>
                            updateRequest(
                              request._id,
                              "Accepted"
                            )
                          }
                        >
                          Accept Request
                        </button>

                        <button
                          className="dr-reject-btn"
                          disabled={updating}
                          onClick={() =>
                            updateRequest(
                              request._id,
                              "Rejected"
                            )
                          }
                        >
                          Decline
                        </button>

                      </div>

                    ) : (
                      <>

                        <p className="dr-waiting">
                          Waiting for the seller to respond.
                        </p>

                        <button
                          className="dr-cancel-btn"
                          disabled={updating}
                          onClick={() =>
                            cancelRequest(request._id)
                          }
                        >
                          Cancel Request
                        </button>

                      </>
                    )}

                  </>
                )}

                {/* ACCEPTED REQUEST */}

                {request.status === "Accepted" && (
                  <div className="dr-handover">

                    <h3>Handover Details</h3>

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
                        {isSeller
                          ? "Arrange a convenient handover."
                          : "Waiting for the seller to arrange handover."}
                      </p>
                    )}

                    {/* ARRANGE OR EDIT HANDOVER */}

                    {isSeller &&
                      canCancel &&
                      editingHandover !== request._id && (
                        <button
                          className="dr-handover-btn"
                          disabled={updating}
                          onClick={() =>
                            openHandoverForm(request)
                          }
                        >
                          {handoverArranged
                            ? "Edit Handover"
                            : "Arrange Handover"}
                        </button>
                      )}

                    {isSeller &&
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
                            maxLength={300}
                            required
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
                            className="dr-handover-btn"
                            type="submit"
                            disabled={updating}
                          >
                            Save Handover
                          </button>

                          <button
                            className="dr-cancel-btn"
                            type="button"
                            disabled={updating}
                            onClick={() =>
                              setEditingHandover(null)
                            }
                          >
                            Close
                          </button>

                        </form>
                      )}

                    {/* PAYMENT CONFIRMATION */}

                    {handoverArranged && (
                      <div className="dr-confirmation">

                        <h3>1. Payment Confirmation</h3>

                        <p>
                          Pay directly to the seller after
                          inspecting the clothing.
                        </p>

                        <p>
                          Buyer payment:{" "}
                          {request.buyerPaymentConfirmed
                            ? "✓ Confirmed"
                            : "Pending"}
                        </p>

                        <p>
                          Seller payment:{" "}
                          {request.sellerPaymentConfirmed
                            ? "✓ Confirmed"
                            : "Pending"}
                        </p>

                        {myPaymentConfirmed ? (
                          <p className="dr-confirmed">
                            ✓ You confirmed payment.
                          </p>

                        ) : (
                          <button
                            className="dr-confirm-btn"
                            disabled={
                              updating ||
                              !handoverTimeReached
                            }
                            onClick={() =>
                              confirmAction(
                                request._id,
                                "payment",
                                isSeller
                                  ? "Have you received the full payment?"
                                  : "Have you paid the full selling price?"
                              )
                            }
                          >
                            {isSeller
                              ? "Confirm Payment Received"
                              : "Confirm Payment Sent"}
                          </button>
                        )}

                        {!handoverTimeReached && (
                          <p className="dr-waiting">
                            Payment confirmation opens at the
                            scheduled handover time.
                            Refresh when it is time.
                          </p>
                        )}

                      </div>
                    )}

                    {/* CLOTHING HANDOVER CONFIRMATION */}

                    {bothPaid && (
                      <div className="dr-confirmation">

                        <h3>2. Clothing Handover</h3>

                        <p>
                          Seller handover:{" "}
                          {request.sellerHandoverConfirmed
                            ? "✓ Confirmed"
                            : "Pending"}
                        </p>

                        <p>
                          Buyer collection:{" "}
                          {request.buyerHandoverConfirmed
                            ? "✓ Confirmed"
                            : "Pending"}
                        </p>

                        {myHandoverConfirmed ? (
                          <p className="dr-confirmed">
                            ✓ Your handover confirmation is saved.
                          </p>

                        ) : (
                          <button
                            className="dr-confirm-btn"
                            disabled={updating}
                            onClick={() =>
                              confirmAction(
                                request._id,
                                "handover",
                                isSeller
                                  ? "Have you handed over the clothing?"
                                  : "Have you received the clothing?"
                              )
                            }
                          >
                            {isSeller
                              ? "Confirm Clothing Handed Over"
                              : "Confirm Clothing Received"}
                          </button>
                        )}

                      </div>
                    )}

                    {/* CANCEL ACCEPTED PURCHASE */}

                    {canCancel && (
                      <button
                        className="dr-cancel-btn"
                        disabled={updating}
                        onClick={() =>
                          cancelRequest(request._id)
                        }
                      >
                        Cancel Purchase
                      </button>
                    )}

                    <p className="resell-payment-note">
                      Fabric Loop does not collect, hold or
                      independently verify payments.
                      Only confirm actions that have actually
                      taken place.
                    </p>

                  </div>
                )}

                {/* COMPLETED SALE */}

                {request.status === "Completed" && (
                  <div className="dr-completed-box">

                    <h3>✓ Sale Completed</h3>

                    <p>
                      Both users confirmed payment and
                      clothing handover.
                    </p>

                    <p>
                      {isSeller ? "Amount received: " : "Amount paid: "}

                      <strong>
                        {formatMoney(request.sellingPrice)}
                      </strong>
                    </p>

                    <p>
                      Completed:{" "}
                      {formatDate(request.completedAt)}
                    </p>

                    <p>
                      This clothing item is now sold.
                    </p>

                  </div>
                )}

                {/* REJECTED REQUEST */}

                {request.status === "Rejected" && (
                  <p className="dr-waiting">
                    This purchase request was declined
                    or another buyer was selected.
                  </p>
                )}

                {/* CANCELLED REQUEST */}

                {request.status === "Cancelled" && (
                  <p className="dr-waiting">
                    This purchase request has been cancelled.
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

export default ResellRequests;