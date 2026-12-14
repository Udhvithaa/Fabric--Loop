import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import "./App.css";

function Browse() {
  const navigate = useNavigate();

  const [clothes, setClothes] = useState([]);
  const [swapRequests, setSwapRequests] = useState([]);
  const [donationRequests, setDonationRequests] = useState([]);
  const [rentalRequests, setRentalRequests] = useState([]);
  const [resellRequests, setResellRequests] = useState([]);
const [resellItem, setResellItem] = useState(null);
const [resellSending, setResellSending] = useState(false);
const [resellMessage, setResellMessage] = useState("");
const [resellLoadError, setResellLoadError] = useState("");
const [resellLoading, setResellLoading] = useState(true);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [category, setCategory] = useState("All");
  const [listingType, setListingType] = useState("All");

  // Swap request states
  const [selectedItem, setSelectedItem] = useState(null);
  const [offeredItem, setOfferedItem] = useState("");
  const [requestMessage, setRequestMessage] = useState("");
  const [sending, setSending] = useState(false);

  // Donation request states
  const [donationItem, setDonationItem] = useState(null);
  const [reason, setReason] = useState("");
  const [agreed, setAgreed] = useState(false);
  const [donationMessage, setDonationMessage] = useState("");
  const [donationSending, setDonationSending] = useState(false);
  const [donationLoadError, setDonationLoadError] = useState("");

  // Individual and NGO request states
  const [requesterType, setRequesterType] = useState("Individual");
  const [organisationName, setOrganisationName] = useState("");
  const [darpanId, setDarpanId] = useState("");
  const [organisationWebsite, setOrganisationWebsite] = useState("");

  // Rental request states
  const [rentalItem, setRentalItem] = useState(null);
  const [startDate, setStartDate] = useState("");
  const [endDate, setEndDate] = useState("");
  const [rentalMessage, setRentalMessage] = useState("");
  const [rentalSending, setRentalSending] = useState(false);
  const [rentalLoadError, setRentalLoadError] = useState("");

  const token = localStorage.getItem("token");

  let currentUser = null;

  try {
    currentUser = JSON.parse(
      localStorage.getItem("user") || "null"
    );
  } catch {
    currentUser = null;
  }

  const currentUserId = currentUser?._id || currentUser?.id;

  const getOwnerId = (item) => {
    if (!item?.owner) return "";

    return typeof item.owner === "object"
      ? item.owner._id
      : item.owner;
  };

  const getRequesterId = (request) => {
    if (!request?.requester) return "";

    return typeof request.requester === "object"
      ? request.requester._id
      : request.requester;
  };

  // Common donation and rental form input style
  const donationInputStyle = {
    display: "block",
    width: "100%",
    padding: "12px",
    margin: "10px 0 18px",
    borderRadius: "8px",
    border: "1px solid #d5ddc9",
    boxSizing: "border-box",
    fontFamily: "inherit",
    background: "#ffffff",
    color: "#103d2c",
  };

  // Load clothing, swap requests and donation requests
  useEffect(() => {
    const fetchData = async () => {
      try {
        const clothesResponse = await fetch(
          "http://localhost:5000/api/clothes"
        );

        if (!clothesResponse.ok) {
          throw new Error("Could not load clothing items.");
        }

        const clothesData = await clothesResponse.json();
        setClothes(clothesData);

        const savedToken = localStorage.getItem("token");

        if (savedToken) {
          // Load swap requests
          const requestsResponse = await fetch(
            "http://localhost:5000/api/swaps",
            {
              headers: {
                Authorization: `Bearer ${savedToken}`,
              },
            }
          );

          if (requestsResponse.ok) {
            const requestsData = await requestsResponse.json();
            setSwapRequests(requestsData);
          }

          // Load donation requests
          try {
            const donationResponse = await fetch(
              "http://localhost:5000/api/donations",
              {
                headers: {
                  Authorization: `Bearer ${savedToken}`,
                },
              }
            );

            if (!donationResponse.ok) {
              throw new Error(
                "Could not load donation requests. Please log in again or refresh."
              );
            }

            const donationData = await donationResponse.json();
            setDonationRequests(donationData);

          } catch (err) {
            setDonationLoadError(err.message);
          }
        }

      } catch (err) {
        setError(err.message);
      } finally {
        setLoading(false);
      }
    };

    fetchData();
  }, []);

  // Load rental requests
  useEffect(() => {
    const loadRentals = async () => {
      if (!token) return;

      try {
        const response = await fetch(
          "http://localhost:5000/api/rentals",
          {
            headers: {
              Authorization: `Bearer ${token}`,
            },
          }
        );

        if (!response.ok) {
          throw new Error("Could not load rental requests.");
        }

        const data = await response.json();

        setRentalRequests(data);
        setRentalLoadError("");

      } catch (err) {
        setRentalLoadError(err.message);
      }
    };

    loadRentals();
  }, [token]);

  // Load purchase requests
useEffect(() => {
  const loadResells = async () => {
    if (!token) {
      setResellLoading(false);
      return;
    }

    setResellLoading(true);

    try {
      const response = await fetch(
        "http://localhost:5000/api/resells",
        {
          headers: {
            Authorization: `Bearer ${token}`
          }
        }
      );

      if (!response.ok) {
        throw new Error("Could not load purchase requests.");
      }

      const data = await response.json();

      setResellRequests(data);
      setResellLoadError("");

    } catch (err) {
      setResellLoadError(err.message);

    } finally {
      setResellLoading(false);
    }
  };

  loadResells();
}, [token]);

  // Only show available clothing on the Explore page
  const availableClothes = clothes.filter(
    (item) => item.status === "Available"
  );

  // Filter available clothing items
  const filteredClothes = availableClothes.filter((item) => {
    const matchesCategory =
      category === "All" || item.category === category;

    const matchesType =
      listingType === "All" || item.listingType === listingType;

    return matchesCategory && matchesType;
  });

  // Show categories of available clothing only
  const categories = [
    "All",
    ...new Set(availableClothes.map((item) => item.category)),
  ];

  // Available clothing items for swapping
  const availableSwapItems = clothes.filter(
    (item) =>
      item.listingType === "Swap" &&
      item.status === "Available" &&
      getOwnerId(item) === currentUserId &&
      item._id !== selectedItem?._id
  );

  // RESELL REQUEST FUNCTIONALITY

const getMyResell = (itemId) => {
  return resellRequests.find(
    (request) =>
      (request.clothing?._id || request.clothing) === itemId &&
      (request.buyer?._id || request.buyer) === currentUserId
  );
};

const openResellForm = (item) => {
  if (!token) {
    navigate("/login");
    return;
  }

  if (getOwnerId(item) === currentUserId) {
    return;
  }

  setResellItem(item);
  setResellMessage("");
};

const sendResellRequest = async (e) => {
  e.preventDefault();

  if (!token) {
    navigate("/login");
    return;
  }

  if (!resellItem || resellSending) return;

  setResellSending(true);
  setResellMessage("");

  try {
    const response = await fetch(
      "http://localhost:5000/api/resells",
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`
        },
        body: JSON.stringify({
          clothingId: resellItem._id
        })
      }
    );

    const data = await response.json();

    if (!response.ok) {
      throw new Error(
        data.message || "Could not send purchase request."
      );
    }

    setResellRequests((previous) => [
      data.resellRequest,
      ...previous
    ]);

    setResellItem(null);

    alert("Purchase request sent successfully!");

  } catch (err) {
    setResellMessage(err.message);

  } finally {
    setResellSending(false);
  }
};

  // RENTAL CALCULATIONS

  const today = new Date().toISOString().slice(0, 10);

  const rentalDays =
    startDate && endDate && endDate >= startDate
      ? Math.round(
          (new Date(endDate) - new Date(startDate)) /
          86400000
        ) + 1
      : 0;

  const rentalAmount =
    Math.round(
      rentalDays * Number(rentalItem?.price || 0) * 100
    ) / 100;

  const deposit = Number(
    rentalItem?.securityDeposit || 0
  );

  const totalRentalAmount =
    Math.round((rentalAmount + deposit) * 100) / 100;

  // Find existing rental request
  const getMyRental = (itemId) => {
    return rentalRequests.find(
      (request) =>
        (request.clothing?._id || request.clothing) === itemId &&
        (request.renter?._id || request.renter) === currentUserId
    );
  };

  // Open rental request form
  const openRentalForm = (item) => {
    if (!token) {
      navigate("/login");
      return;
    }

    if (getOwnerId(item) === currentUserId) {
      return;
    }

    setRentalItem(item);
    setStartDate(today);
    setEndDate(today);
    setRentalMessage("");
  };

  // Send rental request
  const sendRentalRequest = async (e) => {
    e.preventDefault();

    if (!token) {
      navigate("/login");
      return;
    }

    if (!rentalItem || rentalSending) {
      return;
    }

    if (
      startDate < today ||
      rentalDays < 1 ||
      rentalDays > 30
    ) {
      setRentalMessage(
        "Please select valid rental dates for 1–30 days."
      );
      return;
    }

    setRentalSending(true);
    setRentalMessage("");

    try {
      const response = await fetch(
        "http://localhost:5000/api/rentals",
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify({
            clothingId: rentalItem._id,
            startDate,
            endDate,
          }),
        }
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(
          data.message || "Could not send rental request."
        );
      }

      setRentalRequests((previous) => [
        data.rentalRequest,
        ...previous,
      ]);

      setRentalItem(null);

      alert("Rental request sent successfully!");

    } catch (err) {
      setRentalMessage(err.message);

    } finally {
      setRentalSending(false);
    }
  };

  // Open swap request form
  const openSwapForm = (item) => {
    if (!token) {
      alert("Please log in before requesting a swap.");
      navigate("/login");
      return;
    }

    if (getOwnerId(item) === currentUserId) {
      return;
    }

    setSelectedItem(item);
    setOfferedItem("");
    setRequestMessage("");
  };

  // Close swap request form
  const closeSwapForm = () => {
    setSelectedItem(null);
    setRequestMessage("");
    setOfferedItem("");
  };

  // Send swap request
  const sendSwapRequest = async (e) => {
    e.preventDefault();

    if (!token) {
      navigate("/login");
      return;
    }

    if (!offeredItem) {
      setRequestMessage(
        "Please select your clothing item to offer."
      );
      return;
    }

    try {
      setSending(true);
      setRequestMessage("");

      const response = await fetch(
        "http://localhost:5000/api/swaps",
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify({
            requestedClothing: selectedItem._id,
            offeredClothing: offeredItem,
          }),
        }
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(
          data.message || "Could not send swap request."
        );
      }

      setRequestMessage("Swap request sent successfully!");

      const requestsResponse = await fetch(
        "http://localhost:5000/api/swaps",
        {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        }
      );

      if (requestsResponse.ok) {
        const requestsData = await requestsResponse.json();
        setSwapRequests(requestsData);
      }

      setTimeout(() => {
        setSelectedItem(null);
        setRequestMessage("");
      }, 1200);

    } catch (err) {
      setRequestMessage(
        err.message || "Failed to send request."
      );
    } finally {
      setSending(false);
    }
  };

  // Find existing swap request
  const getMyRequest = (itemId) => {
    return swapRequests.find(
      (request) =>
        request.requestedClothing?._id === itemId &&
        getRequesterId(request) === currentUserId
    );
  };

  // Find existing donation request
  const getMyDonation = (itemId) => {
    return donationRequests.find(
      (request) =>
        (request.clothing?._id || request.clothing) === itemId &&
        getRequesterId(request) === currentUserId
    );
  };

  // Open donation request form
  const openDonationForm = (item) => {
    if (!token) {
      navigate("/login");
      return;
    }

    if (getOwnerId(item) === currentUserId) {
      return;
    }

    setDonationItem(item);
    setReason("");
    setAgreed(false);
    setDonationMessage("");

    // Reset requester type and NGO details
    setRequesterType("Individual");
    setOrganisationName("");
    setDarpanId("");
    setOrganisationWebsite("");
  };

  // Check whether NGO details are filled
  const ngoDetailsMissing =
    requesterType === "NGO" &&
    (
      !organisationName.trim() ||
      !darpanId.trim() ||
      !organisationWebsite.trim()
    );

  // Send donation request
  const sendDonationRequest = async (e) => {
    e.preventDefault();

    if (!token) {
      navigate("/login");
      return;
    }

    if (
      !donationItem ||
      !reason.trim() ||
      reason.trim().length > 500 ||
      !agreed ||
      donationSending
    ) {
      return;
    }

    // Validate NGO details
    if (requesterType === "NGO") {
      if (ngoDetailsMissing) {
        setDonationMessage(
          "Please provide all NGO details."
        );
        return;
      }

      try {
        const url = new URL(
          organisationWebsite.trim()
        );

        if (
          !["https:", "http:"].includes(url.protocol) ||
          url.username ||
          url.password
        ) {
          throw new Error("Invalid URL");
        }

      } catch {
        setDonationMessage(
          "Please enter a valid NGO website URL."
        );
        return;
      }
    }

    try {
      setDonationSending(true);
      setDonationMessage("");

      const response = await fetch(
        "http://localhost:5000/api/donations",
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify({
            clothingId: donationItem._id,

            requesterType,

            organisationName:
              requesterType === "NGO"
                ? organisationName.trim()
                : "",

            darpanId:
              requesterType === "NGO"
                ? darpanId.trim()
                : "",

            organisationWebsite:
              requesterType === "NGO"
                ? organisationWebsite.trim()
                : "",

            reason: reason.trim(),

            noResaleAgreement: agreed,
          }),
        }
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(
          data.message || "Could not send donation request."
        );
      }

      setDonationRequests((previous) => [
        data.donationRequest,
        ...previous,
      ]);

      setDonationItem(null);

      alert("Donation request sent successfully!");

    } catch (err) {
      setDonationMessage(err.message);
    } finally {
      setDonationSending(false);
    }
  };

  return (
    <main className="browse-page">

      {/* Navigation */}

      <nav className="browse-nav">
        <Link to="/" className="donate-logo">
          FABRIC<span>LOOP.</span>
        </Link>

        <div className="browse-nav-links">
          <Link to="/">Home</Link>
          <Link to="/donate">Donate an item ↗</Link>
          <Link to="/resell">Sell clothes ↗</Link>
        </div>
      </nav>

      {/* Page heading */}

      <section className="browse-heading">

        <span>THE CIRCULAR WARDROBE</span>

        <h1>
          Find your next <em>favourite.</em>
        </h1>

        <p>
          Discover pre-loved pieces and give clothes a new story.
        </p>

      </section>

      <section className="browse-content">

        {/* Filters */}

        <div className="browse-filters">

          <div>
            <label>Category</label>

            <select
              value={category}
              onChange={(e) => setCategory(e.target.value)}
            >
              {categories.map((item) => (
                <option key={item} value={item}>
                  {item}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label>Listing type</label>

            <select
              value={listingType}
              onChange={(e) => setListingType(e.target.value)}
            >
              <option value="All">All listings</option>
              <option value="Donate">Donate</option>
              <option value="Swap">Swap</option>
              <option value="Rent">Rent</option>
              <option value="Resell">Resell</option>
            </select>
          </div>

          <p>{filteredClothes.length} items found</p>

        </div>

        {/* Loading and error messages */}

        {loading && (
          <p className="browse-message">
            Loading clothes...
          </p>
        )}

        {error && (
          <p className="browse-message error">
            {error}
          </p>
        )}

        {donationLoadError && (
          <p className="browse-message error">
            {donationLoadError}
          </p>
        )}

        {resellLoadError && (
  <p className="browse-message error">
    {resellLoadError} Please refresh.
  </p>
)}

        {rentalLoadError && (
          <p className="browse-message error">
            {rentalLoadError} Please refresh.
          </p>
        )}

        {!loading && !error && filteredClothes.length === 0 && (
          <div className="browse-empty">

            <h2>No clothes found yet.</h2>

            <p>
              Be the first to add something to the circular wardrobe!
            </p>

            <Link to="/donate">Donate an item ↗</Link>

          </div>
        )}

        {/* Clothing cards */}

        <div className="clothes-grid">

          {filteredClothes.map((item) => {
            const isMyItem =
              currentUserId &&
              getOwnerId(item) === currentUserId;

            const myRequest = getMyRequest(item._id);

            const myDonation = getMyDonation(item._id);

            const myRental = getMyRental(item._id);
            const myResell = getMyResell(item._id);

            const activeResell = [
              "Pending",
              "Accepted",
              "Completed"
            ].includes(myResell?.status);
            

            const activeDonation = [
              "Pending",
              "Accepted",
              "Completed",
            ].includes(myDonation?.status);

            const activeRental = [
              "Pending",
              "Accepted",
              "Rented",
            ].includes(myRental?.status);

            return (
              <article
                className="clothing-card"
                key={item._id}
              >

                {item.imageUrl ? (
                  <img
                    src={item.imageUrl}
                    alt={item.title}
                    className="clothing-image"
                  />
                ) : (
                  <div className="clothing-image-placeholder">
                    <span>FABRIC LOOP</span>
                    <span>✳</span>
                  </div>
                )}

                <div className="clothing-card-info">

                  <div className="clothing-card-top">
                    <span>{item.category}</span>
                    <span>{item.listingType}</span>
                  </div>

                  <h3>{item.title}</h3>

                  <p>{item.description}</p>

                  <div className="clothing-card-details">
                    <span>Size: {item.size}</span>
                    <span>{item.condition}</span>
                  </div>

                  <div className="clothing-card-status">
                    {isMyItem
                      ? "My Listing"
                      : item.status || "Available"}
                  </div>

                  {/* Own listing message */}

                  {isMyItem && (
                    <p style={{ fontWeight: "bold" }}>
                      This is your clothing item.
                    </p>
                  )}

                 {/* RESELL REQUEST FUNCTIONALITY */}

{item.listingType === "Resell" && (
  <>
    <p
      style={{
        fontWeight: "bold",
        color: "#103d2c",
        fontSize: "20px"
      }}
    >
      ₹{Number(item.price || 0).toLocaleString("en-IN")}
    </p>

    <p>Fixed selling price</p>

    {!isMyItem && (
      <>
        {myResell && (
          <p style={{ fontWeight: "bold" }}>
            Your purchase request: {myResell.status}
          </p>
        )}

        {item.status === "Available" &&
          !activeResell &&
          !resellLoadError &&
          (!token || !resellLoading) &&
          item.price >= 1 && (
            <button
              className="donate-submit"
              type="button"
              onClick={() => openResellForm(item)}
            >
              {token
                ? "Request Purchase ↗"
                : "Login to Buy ↗"}
            </button>
          )}
      </>
    )}
  </>
)}

 {/* RENTAL REQUEST FUNCTIONALITY */}

                  {item.listingType === "Rent" && (
                    <>

                      <p
                        style={{
                          fontWeight: "bold",
                          color: "#103d2c",
                          fontSize: "18px",
                        }}
                      >
                        ₹{item.price} / day
                      </p>

                      <p>
                        Refundable deposit: ₹
                        {item.securityDeposit || 0}
                      </p>

                      {!isMyItem && (
                        <>

                          {myRental && (
                            <p style={{ fontWeight: "bold" }}>
                              Your rental request:{" "}
                              {myRental.status}
                            </p>
                          )}

                          {item.status === "Available" &&
                            !activeRental &&
                            !rentalLoadError &&
                            item.price >= 1 &&
                            item.securityDeposit >= 1 && (
                              <button
                                className="donate-submit"
                                type="button"
                                onClick={() =>
                                  openRentalForm(item)
                                }
                              >
                                {token
                                  ? "Request Rental ↗"
                                  : "Login to Rent ↗"}
                              </button>
                            )}

                        </>
                      )}

                    </>
                  )}

                  {/* Donation request functionality */}

                  {item.listingType === "Donate" &&
                    !isMyItem && (
                      <>

                        {myDonation && (
                          <p style={{ fontWeight: "bold" }}>
                            Your donation request:{" "}
                            {myDonation.status}
                          </p>
                        )}

                        {item.status === "Available" &&
                          !activeDonation &&
                          !donationLoadError && (
                            <button
                              className="donate-submit"
                              type="button"
                              onClick={() =>
                                openDonationForm(item)
                              }
                            >
                              {token
                                ? "Request Donation ↗"
                                : "Login to Request ↗"}
                            </button>
                          )}

                      </>
                    )}

                  {/* Existing swap request status */}

                  {item.listingType === "Swap" &&
                    !isMyItem &&
                    myRequest && (
                      <p style={{ fontWeight: "bold" }}>
                        Your request: {myRequest.status}
                      </p>
                    )}

                  {/* Swap request button */}

                  {item.listingType === "Swap" &&
                    item.status === "Available" &&
                    !isMyItem &&
                    !myRequest && (
                      <button
                        className="donate-submit"
                        type="button"
                        onClick={() => openSwapForm(item)}
                      >
                        Request Swap ↗
                      </button>
                    )}

                </div>

              </article>
            );
          })}

        </div>

      </section>

      {/* RESELL REQUEST POPUP */}

{resellItem && (
  <div
    style={{
      position: "fixed",
      inset: 0,
      background: "rgba(0,0,0,0.65)",
      display: "flex",
      justifyContent: "center",
      alignItems: "center",
      padding: "20px",
      zIndex: 1000
    }}
  >
    <form
      onSubmit={sendResellRequest}
      role="dialog"
      aria-modal="true"
      aria-labelledby="resell-title"
      style={{
        background: "#f3f0e8",
        color: "#103d2c",
        padding: "30px",
        borderRadius: "18px",
        width: "100%",
        maxWidth: "450px",
        maxHeight: "90vh",
        overflowY: "auto",
        boxSizing: "border-box"
      }}
    >
      <h2 id="resell-title">
        Request Purchase
      </h2>

      {resellItem.imageUrl && (
        <img
          src={resellItem.imageUrl}
          alt={resellItem.title}
          style={{
            width: "100%",
            height: "180px",
            objectFit: "cover",
            borderRadius: "12px",
            margin: "15px 0"
          }}
        />
      )}

      <h3>{resellItem.title}</h3>

      <p>{resellItem.description}</p>

      <p>
        Size: {resellItem.size} · {resellItem.condition}
      </p>

      <div
        style={{
          background: "#e8eddf",
          padding: "18px",
          borderRadius: "12px",
          margin: "20px 0"
        }}
      >
        <p>Total payable</p>

        <h2>
          ₹{Number(resellItem.price).toLocaleString("en-IN")}
        </h2>
      </div>

      <p
        style={{
          fontSize: "13px",
          lineHeight: "1.6"
        }}
      >
        Your purchase request will be sent to the seller.
        Once accepted, the seller will arrange a handover.
        Pay directly to the seller after inspecting the clothing.
        Fabric Loop does not collect or hold payments.
      </p>

      {resellMessage && (
        <p
          role="alert"
          style={{
            color: "#b91c1c",
            fontWeight: "bold",
            margin: "15px 0"
          }}
        >
          {resellMessage}
        </p>
      )}

      <button
        type="submit"
        className="donate-submit"
        disabled={resellSending}
      >
        {resellSending
          ? "Sending..."
          : "Send Purchase Request ↗"}
      </button>

      <button
        type="button"
        disabled={resellSending}
        onClick={() => setResellItem(null)}
        style={{
          display: "block",
          marginTop: "12px",
          padding: "10px",
          width: "100%",
          background: "transparent",
          border: "none",
          cursor: "pointer",
          color: "#103d2c"
        }}
      >
        Close
      </button>

    </form>
  </div>
)}
      
      {/* RENTAL REQUEST POPUP */}

      {rentalItem && (
        <div
          style={{
            position: "fixed",
            inset: 0,
            background: "rgba(0,0,0,0.65)",
            display: "flex",
            justifyContent: "center",
            alignItems: "center",
            padding: "20px",
            zIndex: 1000,
          }}
        >

          <form
            onSubmit={sendRentalRequest}
            role="dialog"
            aria-modal="true"
            aria-labelledby="rental-title"
            style={{
              background: "#f3f0e8",
              color: "#103d2c",
              padding: "30px",
              borderRadius: "18px",
              width: "100%",
              maxWidth: "450px",
              maxHeight: "90vh",
              overflowY: "auto",
              boxSizing: "border-box",
            }}
          >

            <h2 id="rental-title">
              Request Rental
            </h2>

            <p>
              Renting: <strong>{rentalItem.title}</strong>
            </p>

            <label htmlFor="rental-start-date">
              Start Date *
            </label>

            <input
              id="rental-start-date"
              type="date"
              min={today}
              value={startDate}
              onChange={(e) => {
                setStartDate(e.target.value);

                if (endDate < e.target.value) {
                  setEndDate(e.target.value);
                }

                setRentalMessage("");
              }}
              required
              disabled={rentalSending}
              style={donationInputStyle}
            />

            <label htmlFor="rental-end-date">
              Return Date *
            </label>

            <input
              id="rental-end-date"
              type="date"
              min={startDate || today}
              value={endDate}
              onChange={(e) => {
                setEndDate(e.target.value);
                setRentalMessage("");
              }}
              required
              disabled={rentalSending}
              style={donationInputStyle}
            />

            {/* Rental cost breakdown */}

            <div
              style={{
                background: "#e8eddf",
                padding: "18px",
                borderRadius: "12px",
                marginBottom: "20px",
              }}
            >

              <p>
                Rent per day: ₹{rentalItem.price}
              </p>

              <p>
                Rental duration: {rentalDays} day(s)
              </p>

              <p>
                Rental charge: ₹{rentalAmount.toFixed(2)}
              </p>

              <p>
                Refundable deposit: ₹{deposit.toFixed(2)}
              </p>

              <hr />

              <h3>
                Total payable: ₹
                {totalRentalAmount.toFixed(2)}
              </h3>

              <small>
                Both selected dates are included in the
                rental charge. Maximum rental duration
                is 30 days.
              </small>

            </div>

            <p
              style={{
                fontSize: "13px",
                lineHeight: "1.6",
              }}
            >
              Pay the rental charge and security deposit
              directly to the owner during handover.
              Fabric Loop does not collect or hold money.
              The deposit is refundable after satisfactory
              return of the clothing.
            </p>

            {rentalDays > 30 && (
              <p style={{ color: "#b91c1c" }}>
                Maximum rental duration is 30 days.
              </p>
            )}

            {rentalMessage && (
              <p
                role="alert"
                style={{
                  color: "#b91c1c",
                  fontWeight: "bold",
                  margin: "15px 0",
                }}
              >
                {rentalMessage}
              </p>
            )}

            <button
              type="submit"
              className="donate-submit"
              disabled={
                rentalSending ||
                rentalDays < 1 ||
                rentalDays > 30 ||
                startDate < today
              }
            >
              {rentalSending
                ? "Sending..."
                : "Send Rental Request ↗"}
            </button>

            <button
              type="button"
              disabled={rentalSending}
              onClick={() => setRentalItem(null)}
              style={{
                display: "block",
                marginTop: "12px",
                padding: "10px",
                width: "100%",
                background: "transparent",
                border: "none",
                cursor: "pointer",
                color: "#103d2c",
              }}
            >
              Close
            </button>

          </form>

        </div>
      )}

      {/* SWAP REQUEST POPUP */}

      {selectedItem && (
        <div
          style={{
            position: "fixed",
            inset: 0,
            background: "rgba(0,0,0,0.65)",
            display: "flex",
            justifyContent: "center",
            alignItems: "center",
            padding: "20px",
            zIndex: 1000,
          }}
        >

          <form
            onSubmit={sendSwapRequest}
            style={{
              background: "#f3f0e8",
              color: "#103d2c",
              padding: "30px",
              borderRadius: "18px",
              width: "100%",
              maxWidth: "450px",
              maxHeight: "90vh",
              overflowY: "auto",
            }}
          >

            <h2>Request a Swap</h2>

            <p>
              You want: <strong>{selectedItem.title}</strong>
            </p>

            <label>
              Select your clothing item to offer *
            </label>

            <select
              value={offeredItem}
              onChange={(e) =>
                setOfferedItem(e.target.value)
              }
              required
              style={{
                display: "block",
                width: "100%",
                padding: "12px",
                margin: "10px 0 20px",
                borderRadius: "8px",
                border: "1px solid #d5ddc9",
                boxSizing: "border-box",
              }}
            >

              <option value="">
                Choose your clothing item
              </option>

              {availableSwapItems.map((item) => (
                <option key={item._id} value={item._id}>
                  {item.title} - Size {item.size}
                </option>
              ))}

            </select>

            {availableSwapItems.length === 0 && (
              <p>
                You don't have another available Swap listing
                to offer. Add your own clothing in the Swap
                section first.
              </p>
            )}

            {requestMessage && (
              <p
                style={{
                  margin: "15px 0",
                  fontWeight: "bold",
                }}
              >
                {requestMessage}
              </p>
            )}

            <button
              type="submit"
              className="donate-submit"
              disabled={
                sending || availableSwapItems.length === 0
              }
            >
              {sending
                ? "Sending..."
                : "Send Swap Request ↗"}
            </button>

            <button
              type="button"
              onClick={closeSwapForm}
              style={{
                display: "block",
                marginTop: "12px",
                padding: "10px",
                width: "100%",
                background: "transparent",
                border: "none",
                cursor: "pointer",
                color: "#103d2c",
              }}
            >
              Close
            </button>

          </form>

        </div>
      )}

      {/* DONATION REQUEST POPUP */}

      {donationItem && (
        <div
          style={{
            position: "fixed",
            inset: 0,
            background: "rgba(0,0,0,0.65)",
            display: "flex",
            justifyContent: "center",
            alignItems: "center",
            padding: "20px",
            zIndex: 1000,
          }}
        >

          <form
            onSubmit={sendDonationRequest}
            role="dialog"
            aria-modal="true"
            aria-labelledby="donation-title"
            style={{
              background: "#f3f0e8",
              color: "#103d2c",
              padding: "30px",
              borderRadius: "18px",
              width: "100%",
              maxWidth: "450px",
              maxHeight: "90vh",
              overflowY: "auto",
              boxSizing: "border-box",
            }}
          >

            <h2 id="donation-title">
              Request Donation
            </h2>

            <p>
              You want: <strong>{donationItem.title}</strong>
            </p>

            {/* Requester type */}

            <label htmlFor="requester-type">
              Requesting as *
            </label>

            <select
              id="requester-type"
              value={requesterType}
              onChange={(e) => {
                setRequesterType(e.target.value);
                setDonationMessage("");
              }}
              required
              disabled={donationSending}
              style={donationInputStyle}
            >
              <option value="Individual">
                Individual
              </option>

              <option value="NGO">
                NGO Representative
              </option>
            </select>

            {/* NGO details */}

            {requesterType === "NGO" && (
              <>

                <label htmlFor="organisation-name">
                  Organisation Name *
                </label>

                <input
                  id="organisation-name"
                  type="text"
                  value={organisationName}
                  onChange={(e) =>
                    setOrganisationName(e.target.value)
                  }
                  placeholder="Enter NGO name"
                  required
                  maxLength={200}
                  disabled={donationSending}
                  style={donationInputStyle}
                />

                <label htmlFor="darpan-id">
                  NGO Darpan ID *
                </label>

                <input
                  id="darpan-id"
                  type="text"
                  value={darpanId}
                  onChange={(e) =>
                    setDarpanId(e.target.value)
                  }
                  placeholder="Enter NGO Darpan ID"
                  required
                  maxLength={50}
                  disabled={donationSending}
                  style={donationInputStyle}
                />

                <label htmlFor="organisation-website">
                  Official Website *
                </label>

                <input
                  id="organisation-website"
                  type="url"
                  value={organisationWebsite}
                  onChange={(e) =>
                    setOrganisationWebsite(e.target.value)
                  }
                  placeholder="https://example.org"
                  required
                  maxLength={500}
                  disabled={donationSending}
                  style={donationInputStyle}
                />

                <p
                  style={{
                    fontSize: "13px",
                    lineHeight: "1.6",
                    marginBottom: "18px",
                  }}
                >
                  Provide accurate organisation details.
                  The donor will cross-check your NGO
                  information before accepting your request.
                </p>

              </>
            )}

            {/* Reason for requesting */}

            <label htmlFor="donation-reason">
              Why would you like this clothing? *
            </label>

            <textarea
              id="donation-reason"
              required
              maxLength={500}
              rows={4}
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              placeholder={
                requesterType === "NGO"
                  ? "Explain how your organisation will use the donated clothing..."
                  : "Enter your reason..."
              }
              disabled={donationSending}
              style={{
                ...donationInputStyle,
                margin: "10px 0",
                resize: "vertical",
              }}
            />

            <p style={{ fontSize: "13px" }}>
              {reason.length}/500 characters
            </p>

            {/* No resale agreement */}

            <label
              style={{
                display: "flex",
                gap: "10px",
                alignItems: "center",
                margin: "15px 0",
              }}
            >

              <input
                type="checkbox"
                required
                checked={agreed}
                disabled={donationSending}
                onChange={(e) =>
                  setAgreed(e.target.checked)
                }
              />

              I agree not to resell the donated clothing.

            </label>

            {/* Error message */}

            {donationMessage && (
              <p
                role="alert"
                style={{
                  color: "#b91c1c",
                  fontWeight: "bold",
                  margin: "15px 0",
                }}
              >
                {donationMessage}
              </p>
            )}

            {/* Submit request */}

            <button
              type="submit"
              className="donate-submit"
              disabled={
                donationSending ||
                !reason.trim() ||
                !agreed ||
                ngoDetailsMissing
              }
            >
              {donationSending
                ? "Sending..."
                : "Send Donation Request ↗"}
            </button>

            <button
              type="button"
              disabled={donationSending}
              onClick={() => setDonationItem(null)}
              style={{
                display: "block",
                marginTop: "12px",
                padding: "10px",
                width: "100%",
                background: "transparent",
                border: "none",
                cursor: "pointer",
                color: "#103d2c",
              }}
            >
              Close
            </button>

          </form>

        </div>
      )}

    </main>
  );
}

export default Browse;