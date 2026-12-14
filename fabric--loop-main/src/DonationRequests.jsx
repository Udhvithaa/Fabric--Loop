import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import "./App.css";

const API = "http://localhost:5000/api/donations";

function DonationRequests() {
  const navigate = useNavigate();

  const [requests, setRequests] = useState([]);
  const [activeTab, setActiveTab] = useState("incoming");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const [updating, setUpdating] = useState(null);

  const [ngoChecks, setNgoChecks] = useState({});

  const [editingHandover, setEditingHandover] =
    useState(null);

  const [handoverLocation, setHandoverLocation] =
    useState("");

  const [handoverDate, setHandoverDate] =
    useState("");

  const token = localStorage.getItem("token");

  let user = null;

  try {
    user = JSON.parse(
      localStorage.getItem("user") || "null"
    );
  } catch {
    user = null;
  }

  const userId = user?._id || user?.id;

  const getId = (person) => {
    if (!person) return "";

    return typeof person === "object"
      ? String(person._id)
      : String(person);
  };

  // Validate website links before displaying them

  const getSafeWebsite = (website) => {
    try {
      const url = new URL(website);

      if (
        ["https:", "http:"].includes(url.protocol) &&
        !url.username &&
        !url.password
      ) {
        return url.href;
      }

      return null;
    } catch {
      return null;
    }
  };

  // FETCH DONATION REQUESTS

  const fetchRequests = async () => {
    try {
      const response = await fetch(API, {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(
          data.message || "Unable to load requests."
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

  // FILTER REQUESTS

  const incomingRequests = requests.filter(
    (request) =>
      getId(request.donor) === String(userId)
  );

  const outgoingRequests = requests.filter(
    (request) =>
      getId(request.requester) === String(userId)
  );

  const displayedRequests =
    activeTab === "incoming"
      ? incomingRequests
      : outgoingRequests;

  const pendingCount = incomingRequests.filter(
    (request) => request.status === "Pending"
  ).length;

  const completedCount = requests.filter(
    (request) => request.status === "Completed"
  ).length;

  // PERFORM BACKEND ACTION

  const performAction = async (
    requestId,
    endpoint = "",
    body = {}
  ) => {
    setUpdating(requestId);
    setError("");
    setMessage("");

    try {
      const response = await fetch(
        `${API}/${requestId}${endpoint}`,
        {
          method: "PATCH",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify(body),
        }
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(
          data.message || "Something went wrong."
        );
      }

      setMessage(data.message);

      await fetchRequests();

      return true;

    } catch (err) {
      setError(err.message);
      return false;

    } finally {
      setUpdating(null);
    }
  };

  // ACCEPT OR REJECT

  const updateRequest = async (requestId, status) => {

    const request = requests.find(
      (item) => item._id === requestId
    );

    if (!request) {
      setError("Donation request not found.");
      return;
    }

    const isNGO =
      request.requesterType === "NGO";

    const ngoCrossChecked =
      ngoChecks[requestId] === true;

    if (
      status === "Accepted" &&
      isNGO &&
      !ngoCrossChecked
    ) {
      setError(
        "Please cross-check the NGO details before accepting."
      );
      return;
    }

    const action =
      status === "Accepted" ? "accept" : "decline";

    const confirmed = window.confirm(
      `Are you sure you want to ${action} this donation request?`
    );

    if (!confirmed) return;

    const success = await performAction(
      requestId,
      "",
      {
        status,
        ngoCrossChecked,
      }
    );

    if (success) {
      setNgoChecks((previous) => ({
        ...previous,
        [requestId]: false,
      }));
    }
  };

  // FORMAT DATE

  const formatDate = (date) => {
    if (!date) return "Not scheduled";

    return new Date(date).toLocaleString("en-IN", {
      day: "numeric",
      month: "short",
      year: "numeric",
      hour: "numeric",
      minute: "2-digit",
    });
  };

  const toLocalDateTime = (date) => {
    if (!date) return "";

    const value = new Date(date);

    const localDate = new Date(
      value.getTime() -
        value.getTimezoneOffset() * 60000
    );

    return localDate.toISOString().slice(0, 16);
  };

  // OPEN HANDOVER FORM

  const openHandoverForm = (request) => {
    setEditingHandover(request._id);

    setHandoverLocation(
      request.handoverLocation || ""
    );

    setHandoverDate(
      toLocalDateTime(request.handoverDate)
    );

    setError("");
    setMessage("");
  };

  // SAVE HANDOVER

  const saveHandover = async (event, requestId) => {
    event.preventDefault();

    if (!handoverLocation.trim() || !handoverDate) {
      setError(
        "Please enter the handover location and date."
      );
      return;
    }

    const date = new Date(handoverDate);

    if (
      Number.isNaN(date.getTime()) ||
      date.getTime() <= Date.now()
    ) {
      setError(
        "Please select a future handover date and time."
      );
      return;
    }

    const success = await performAction(
      requestId,
      "/handover",
      {
        handoverLocation: handoverLocation.trim(),
        handoverDate: date.toISOString(),
      }
    );

    if (success) {
      setEditingHandover(null);
      setHandoverLocation("");
      setHandoverDate("");
    }
  };

  // CONFIRM HANDOVER

  const confirmHandover = async (
    requestId,
    isDonor
  ) => {
    const confirmed = window.confirm(
      isDonor
        ? "Have you physically handed over the clothing?"
        : "Have you physically received the clothing?"
    );

    if (!confirmed) return;

    await performAction(requestId, "/confirm");
  };

  // CANCEL DONATION

  const cancelDonation = async (requestId) => {
    const confirmed = window.confirm(
      "Are you sure you want to cancel this donation request?"
    );

    if (!confirmed) return;

    await performAction(requestId, "/cancel");
  };

  return (
    <main className="dr-page">

      {/* NAVIGATION */}

      <nav className="dr-nav">

        <Link to="/" className="donate-logo">
          FABRIC<span>LOOP.</span>
        </Link>

        <div className="dr-nav-links">

          <Link to="/">Home</Link>

          <Link to="/browse">
            Browse Clothes ↗
          </Link>

        </div>

      </nav>

      {/* PAGE HEADING */}

      <section className="dr-heading">

        <span className="dr-label">
          YOUR DONATION JOURNEY
        </span>

        <h1>
          DONATION
          <br />
          <em>REQUESTS.</em>
        </h1>

        <p>
          Manage your clothing donations, connect
          with recipients and give your clothes
          a meaningful second life.
        </p>

      </section>

      {/* STATISTICS */}

      <section className="dr-stats">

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
          <p>Pending Requests</p>
        </div>

        <div className="dr-stat">
          <h2>{completedCount}</h2>
          <p>Completed Donations</p>
        </div>

      </section>

      {/* TABS */}

      <div className="dr-tabs">

        <button
          className={
            activeTab === "incoming" ? "active" : ""
          }
          onClick={() => setActiveTab("incoming")}
        >
          Incoming Requests ({incomingRequests.length})
        </button>

        <button
          className={
            activeTab === "outgoing" ? "active" : ""
          }
          onClick={() => setActiveTab("outgoing")}
        >
          Outgoing Requests ({outgoingRequests.length})
        </button>

        <button
          className="dr-refresh"
          onClick={() => {
            setError("");
            setNgoChecks({});
            fetchRequests();
          }}
          disabled={loading || updating !== null}
        >
          ↻ Refresh
        </button>

      </div>

      {/* MESSAGES */}

      {error && (
        <div
          className="dr-error"
          style={{
            background: "#ffe5e5",
            color: "#a12626",
            padding: "15px",
            borderRadius: "10px",
            margin: "15px 0",
          }}
        >
          {error}
        </div>
      )}

      {message && (
        <div
          className="dr-success"
          style={{
            background: "#e0f2d7",
            color: "#103d2c",
            padding: "15px",
            borderRadius: "10px",
            margin: "15px 0",
          }}
        >
          {message}
        </div>
      )}

      {/* LOADING */}

      {loading ? (

        <div className="dr-empty">
          <h3>Loading donation requests...</h3>
        </div>

      ) : displayedRequests.length === 0 ? (

        <div className="dr-empty">

          <h2>♡</h2>

          <h3>No donation requests yet.</h3>

          <p>
            {activeTab === "incoming"
              ? "Requests for your donated clothes will appear here."
              : "Your clothing donation requests will appear here."}
          </p>

          <Link to="/browse">
            Browse Clothes ↗
          </Link>

        </div>

      ) : (

        <section className="dr-grid">

          {displayedRequests.map((request) => {

            const isDonor =
              getId(request.donor) === String(userId);

            const isNGO =
              request.requesterType === "NGO";

            const ngoCrossChecked =
              ngoChecks[request._id] === true;

            const safeWebsite = getSafeWebsite(
              request.organisationWebsite
            );

            const clothing = request.clothing;

            const otherUser = isDonor
              ? request.requester
              : request.donor;

            const alreadyConfirmed = isDonor
              ? request.donorConfirmed
              : request.receiverConfirmed;

            const hasConfirmation =
              request.donorConfirmed ||
              request.receiverConfirmed;

            const isUpdating =
              updating === request._id;

            const handoverReady =
              request.handoverLocation &&
              request.handoverDate;

            const handoverTimeReached =
              handoverReady &&
              new Date(request.handoverDate).getTime() <=
                Date.now();

            return (

              <article
                className="dr-card"
                key={request._id}
              >

                {/* CLOTHING DETAILS */}

                <div className="dr-card-top">

                  {clothing?.imageUrl && (
                    <img
                      className="dr-image"
                      src={clothing.imageUrl}
                      alt={clothing.title || "Clothing"}
                    />
                  )}

                  <div className="dr-card-info">

                    <span
                      className={`dr-status ${request.status.toLowerCase()}`}
                    >
                      {request.status}
                    </span>

                    <h2>
                      {clothing?.title ||
                        "Clothing unavailable"}
                    </h2>

                    <p>
                      {isDonor
                        ? "Requested by: "
                        : "Donated by: "}

                      <strong>
                        {otherUser?.name || "User"}
                      </strong>
                    </p>

                    <p>
                      Request type:{" "}
                      <strong>
                        {isNGO
                          ? "NGO Representative"
                          : "Individual"}
                      </strong>
                    </p>

                    <p>
                      Requested on:{" "}
                      {formatDate(request.createdAt)}
                    </p>

                  </div>

                </div>

                {/* NGO DETAILS */}

                {isNGO && (

                  <div className="dr-reason">

                    <h4>Organisation Details</h4>

                    <p>
                      <strong>Organisation:</strong>{" "}
                      {request.organisationName}
                    </p>

                    <p>
                      <strong>NGO Darpan ID:</strong>{" "}
                      {request.darpanId}
                    </p>

                    <p style={{ overflowWrap: "anywhere" }}>
                      <strong>Website:</strong>{" "}

                      {safeWebsite ? (
                        <a
                          href={safeWebsite}
                          target="_blank"
                          rel="noopener noreferrer"
                          style={{
                            color: "#103d2c",
                            textDecoration: "underline",
                          }}
                        >
                          {request.organisationWebsite} ↗
                        </a>
                      ) : (
                        "Website unavailable"
                      )}

                    </p>

                    <p
                      style={{
                        fontSize: "13px",
                        marginTop: "10px",
                      }}
                    >
                      Organisation details are provided
                      by the requester and are not
                      independently verified by Fabric Loop.
                    </p>

                    {/* DONOR CROSS-CHECK */}

                    {isDonor &&
                      request.status === "Pending" && (

                        <>

                          <a
                            href="https://ngodarpan.gov.in/"
                            target="_blank"
                            rel="noopener noreferrer"
                            style={{
                              display: "inline-block",
                              color: "#103d2c",
                              fontWeight: "bold",
                              textDecoration: "underline",
                              margin: "12px 0",
                            }}
                          >
                            Cross-check on NGO Darpan ↗
                          </a>

                          <p
                            style={{
                              fontSize: "13px",
                              lineHeight: "1.6",
                            }}
                          >
                            Check the organisation's
                            registration and independently
                            contact the NGO to confirm that
                            the requester represents it.
                          </p>

                          <label
                            style={{
                              display: "flex",
                              alignItems: "flex-start",
                              gap: "10px",
                              fontSize: "14px",
                              marginTop: "15px",
                              cursor: "pointer",
                            }}
                          >

                            <input
                              type="checkbox"
                              checked={ngoCrossChecked}
                              disabled={updating !== null}
                              onChange={(event) => {
                                const checked =
                                  event.target.checked;

                                setNgoChecks((previous) => ({
                                  ...previous,
                                  [request._id]: checked,
                                }));
                              }}
                              style={{
                                accentColor: "#103d2c",
                                marginTop: "3px",
                                width: "16px",
                                height: "16px",
                                flexShrink: 0,
                              }}
                            />

                            I have cross-checked the NGO
                            registration and confirmed the
                            requester's affiliation.

                          </label>

                        </>

                    )}

                  </div>

                )}

                {/* REQUEST REASON */}

                <div className="dr-reason">

                  <h4>Reason for requesting</h4>

                  <p>{request.reason}</p>

                </div>

                {/* NO RESALE AGREEMENT */}

                <div className="dr-agreement">

                  {request.noResaleAgreement
                    ? "✓ Recipient has agreed not to resell donated clothing."
                    : "No-resale agreement not recorded."}

                </div>

                {/* PENDING REQUEST */}

                {request.status === "Pending" && (

                  <div className="dr-actions">

                    {isDonor ? (

                      <>

                        <button
                          className="dr-accept-btn"
                          disabled={
                            updating !== null ||
                            (isNGO && !ngoCrossChecked)
                          }
                          onClick={() =>
                            updateRequest(
                              request._id,
                              "Accepted"
                            )
                          }
                          style={{
                            opacity:
                              isNGO && !ngoCrossChecked
                                ? 0.5
                                : 1,
                          }}
                        >
                          Accept Request
                        </button>

                        <button
                          className="dr-reject-btn"
                          disabled={updating !== null}
                          onClick={() =>
                            updateRequest(
                              request._id,
                              "Rejected"
                            )
                          }
                        >
                          Decline Request
                        </button>

                      </>

                    ) : (

                      <>

                        <p className="dr-waiting">
                          {isNGO
                            ? "Waiting for the donor to cross-check your NGO details and respond."
                            : "Waiting for the donor to respond."}
                        </p>

                        <button
                          className="dr-cancel-btn"
                          disabled={isUpdating}
                          onClick={() =>
                            cancelDonation(request._id)
                          }
                        >
                          Cancel Request
                        </button>

                      </>

                    )}

                  </div>

                )}

                {/* ACCEPTED REQUEST */}

                {request.status === "Accepted" && (

                  <div className="dr-handover">

                    <h3>Clothing Handover</h3>

                    {handoverReady ? (

                      <div className="dr-handover-details">

                        <p>
                          <strong>Location:</strong>{" "}
                          {request.handoverLocation}
                        </p>

                        <p>
                          <strong>Date and time:</strong>{" "}
                          {formatDate(
                            request.handoverDate
                          )}
                        </p>

                      </div>

                    ) : (

                      <p className="dr-waiting">

                        {isDonor
                          ? "Arrange a location and time for the handover."
                          : "Waiting for the donor to arrange handover details."}

                      </p>

                    )}

                    {/* ARRANGE HANDOVER BUTTON */}

                    {isDonor &&
                      !hasConfirmation &&
                      editingHandover !== request._id && (

                        <button
                          className="dr-handover-btn"
                          disabled={isUpdating}
                          onClick={() =>
                            openHandoverForm(request)
                          }
                        >
                          {handoverReady
                            ? "Edit Handover Details"
                            : "Arrange Handover"}
                        </button>

                    )}

                    {/* HANDOVER FORM */}

                    {isDonor &&
                      !hasConfirmation &&
                      editingHandover === request._id && (

                        <form
                          className="dr-handover-form"
                          onSubmit={(event) =>
                            saveHandover(
                              event,
                              request._id
                            )
                          }
                        >

                          <label>
                            Handover Location
                          </label>

                          <input
                            type="text"
                            placeholder="Enter a safe public meeting location"
                            value={handoverLocation}
                            maxLength={300}
                            required
                            onChange={(event) =>
                              setHandoverLocation(
                                event.target.value
                              )
                            }
                          />

                          <label>
                            Handover Date and Time
                          </label>

                          <input
                            type="datetime-local"
                            value={handoverDate}
                            required
                            onChange={(event) =>
                              setHandoverDate(
                                event.target.value
                              )
                            }
                          />

                          <button
                            type="submit"
                            className="dr-handover-btn"
                            disabled={isUpdating}
                          >
                            Save Handover Details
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

                    {/* CONFIRMATION STATUS */}

                    {handoverReady && (

                      <div className="dr-confirmation">

                        <h4>Handover Confirmation</h4>

                        <p
                          className={
                            request.donorConfirmed
                              ? "dr-confirmed"
                              : "dr-waiting"
                          }
                        >
                          {request.donorConfirmed
                            ? "✓ Donor confirmed handover"
                            : "○ Waiting for donor confirmation"}
                        </p>

                        <p
                          className={
                            request.receiverConfirmed
                              ? "dr-confirmed"
                              : "dr-waiting"
                          }
                        >
                          {request.receiverConfirmed
                            ? "✓ Recipient confirmed receipt"
                            : "○ Waiting for recipient confirmation"}
                        </p>

                        {!alreadyConfirmed && (

                          <>

                            <button
                              className="dr-confirm-btn"
                              disabled={
                                isUpdating ||
                                !handoverTimeReached
                              }
                              onClick={() =>
                                confirmHandover(
                                  request._id,
                                  isDonor
                                )
                              }
                            >
                              {isDonor
                                ? "Confirm Clothes Handed Over"
                                : "Confirm Clothes Received"}
                            </button>

                            {!handoverTimeReached && (
                              <p className="dr-waiting">
                                Confirmation becomes available
                                after the scheduled handover time.
                                Refresh the page when it is time.
                              </p>
                            )}

                          </>

                        )}

                        {alreadyConfirmed && (

                          <p className="dr-confirmed">
                            ✓ Your confirmation has been saved.
                          </p>

                        )}

                      </div>

                    )}

                    {/* CANCEL ACCEPTED DONATION */}

                    {!hasConfirmation && (

                      <button
                        className="dr-cancel-btn"
                        disabled={isUpdating}
                        onClick={() =>
                          cancelDonation(request._id)
                        }
                      >
                        Cancel Donation
                      </button>

                    )}

                  </div>

                )}

                {/* COMPLETED DONATION */}

                {request.status === "Completed" && (

                  <div className="dr-completed-box">

                    <h3>✓ Donation Completed!</h3>

                    <p>
                      Both users have confirmed the
                      clothing handover.
                    </p>

                    <p>
                      Completed on:{" "}
                      {formatDate(request.completedAt)}
                    </p>

                    <p>
                      Thank you for giving clothes
                      a second life.
                    </p>

                  </div>

                )}

                {/* REJECTED REQUEST */}

                {request.status === "Rejected" && (

                  <div className="dr-waiting">
                    This donation request was declined.
                  </div>

                )}

                {/* CANCELLED REQUEST */}

                {request.status === "Cancelled" && (

                  <div className="dr-waiting">
                    This donation request was cancelled.
                  </div>

                )}

              </article>

            );
          })}

        </section>

      )}

      <footer className="dr-footer">
        © 2026 Fabric Loop · Built for a circular future.
      </footer>

    </main>
  );
}

export default DonationRequests;