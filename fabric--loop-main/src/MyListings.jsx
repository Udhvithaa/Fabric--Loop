import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import "./App.css";

function MyListings() {
  const navigate = useNavigate();

  const [clothes, setClothes] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const [filter, setFilter] = useState("All");

  const [deleting, setDeleting] = useState(null);

  let user = null;

  try {
    user = JSON.parse(
      localStorage.getItem("user") || "null"
    );
  } catch {
    user = null;
  }

  const token = localStorage.getItem("token");
  const currentUserId = user?._id || user?.id;

  useEffect(() => {
    if (!token || !currentUserId) {
      navigate("/login");
      return;
    }

    const fetchMyListings = async () => {
      try {
        const response = await fetch(
          "http://localhost:5000/api/clothes"
        );

        if (!response.ok) {
          throw new Error("Could not load your listings.");
        }

        const data = await response.json();

        const myClothes = data.filter((item) => {
          const ownerId =
            typeof item.owner === "object"
              ? item.owner?._id
              : item.owner;

          return (
            ownerId === currentUserId &&
            item.status !== "Withdrawn"
          );
        });

        setClothes(myClothes);

      } catch (err) {
        setError(err.message);

      } finally {
        setLoading(false);
      }
    };

    fetchMyListings();

  }, [navigate, token, currentUserId]);

  // Delete a clothing listing
  const deleteListing = async (item) => {
    if (deleting) return;

    if (!token) {
      navigate("/login");
      return;
    }

    if (item.status !== "Available") {
      setError("Only available listings can be deleted.");
      return;
    }

    const confirmed = window.confirm(
      `Delete "${item.title}"?\n\n` +
      "Any pending requests for this clothing will be cancelled.\n\n" +
      "This listing will be removed from Explore and My Listings."
    );

    if (!confirmed) return;

    setDeleting(item._id);
    setError("");
    setMessage("");

    try {
      const response = await fetch(
        `http://localhost:5000/api/clothes/${item._id}`,
        {
          method: "DELETE",
          headers: {
            Authorization: `Bearer ${token}`
          }
        }
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(
          data.message || "Could not delete listing."
        );
      }

      setClothes((previous) =>
        previous.filter(
          (clothing) => clothing._id !== item._id
        )
      );

      setMessage(data.message);

    } catch (err) {
      setError(err.message);

    } finally {
      setDeleting(null);
    }
  };

  const filteredClothes =
    filter === "All"
      ? clothes
      : clothes.filter(
          (item) => item.listingType === filter
        );

  return (
    <main className="my-listings-page">

      {/* NAVBAR */}

      <nav className="my-listings-nav">

        <Link to="/" className="donate-logo">
          FABRIC<span>LOOP.</span>
        </Link>

        <div>
          <Link to="/">Home</Link>
          <Link to="/browse">Browse Clothes</Link>
          <Link to="/swap-requests">Swap Requests</Link>
        </div>

      </nav>

      {/* PAGE HEADING */}

      <section className="my-listings-heading">

        <span>YOUR CIRCULAR WARDROBE</span>

        <h1>
          My <em>Listings.</em>
        </h1>

        <p>
          Everything you've shared with the Fabric Loop
          community, all in one place.
        </p>

        <div className="my-listings-count">
          <strong>{clothes.length}</strong>
          <span>Your total listings</span>
        </div>

      </section>

      {/* FILTERS */}

      <section className="my-listings-content">

        <div className="my-listings-filters">

          {["All", "Donate", "Swap", "Rent", "Resell"].map(
            (type) => (
              <button
                key={type}
                className={
                  filter === type ? "active-filter" : ""
                }
                onClick={() => setFilter(type)}
              >
                {type}
              </button>
            )
          )}

        </div>

        {loading && (
          <p className="my-listings-message">
            Loading your listings...
          </p>
        )}

        {error && (
          <p className="my-listings-message error">
            {error}
          </p>
        )}

        {message && (
          <p className="my-listings-success">
            ✓ {message}
          </p>
        )}

        {!loading &&
          !error &&
          filteredClothes.length === 0 && (

            <div className="my-listings-empty">

              <div>♻</div>

              <h2>
                {clothes.length === 0
                  ? "Your wardrobe is waiting!"
                  : "No listings in this category."}
              </h2>

              <p>
                {clothes.length === 0
                  ? "Start your Fabric Loop journey by sharing your first clothing item."
                  : "Try another category to see your listings."}
              </p>

              {clothes.length === 0 && (
                <div className="my-listings-actions">

                  <button
                    onClick={() => navigate("/donate")}
                  >
                    Donate Clothes ↗
                  </button>

                  <button
                    onClick={() => navigate("/swap")}
                  >
                    List for Swap ↗
                  </button>

                  <button
                    onClick={() => navigate("/rent")}
                  >
                    Rent Clothes ↗
                  </button>

                  <button
                    onClick={() => navigate("/resell")}
                  >
                    Sell Clothes ↗
                  </button>

                </div>
              )}

            </div>
          )}

        {/* CLOTHING GRID */}

        {!loading && filteredClothes.length > 0 && (

          <div className="my-listings-grid">

            {filteredClothes.map((item) => (

              <article
                className="my-listing-card"
                key={item._id}
              >

                {item.imageUrl ? (
                  <img
                    src={item.imageUrl}
                    alt={item.title}
                  />
                ) : (
                  <div className="my-listing-placeholder">
                    FABRIC LOOP ✳
                  </div>
                )}

                <div className="my-listing-details">

                  <div className="my-listing-tags">
                    <span>{item.listingType}</span>
                    <span>{item.category}</span>
                  </div>

                  <h3>{item.title}</h3>

                  <p>{item.description}</p>

                  <div className="my-listing-meta">
                    <span>Size: {item.size}</span>
                    <span>{item.condition}</span>
                  </div>

                  {/* RENTAL PRICE */}

                  {item.listingType === "Rent" && (
                    <div className="my-listing-price">

                      <strong>
                        ₹{item.price} / day
                      </strong>

                      <p>
                        Deposit: ₹{item.securityDeposit || 0}
                      </p>

                    </div>
                  )}

                  {/* SELLING PRICE */}

                  {item.listingType === "Resell" && (
                    <div className="my-listing-price">

                      <strong>
                        ₹{item.price}
                      </strong>

                      <p>Fixed selling price</p>

                    </div>
                  )}

                  {/* LISTING STATUS */}

                  <div className="my-listing-status">

                    <span>Status</span>

                    <strong>
                      {item.listingType === "Resell" &&
                      item.status === "Completed"
                        ? "Sold"
                        : item.status || "Available"}
                    </strong>

                  </div>

                  {/* DELETE LISTING */}

                  {item.status === "Available" ? (

                    <button
                      type="button"
                      className="delete-listing-btn"
                      disabled={deleting !== null}
                      onClick={() => deleteListing(item)}
                    >
                      {deleting === item._id
                        ? "Deleting..."
                        : "Delete Listing"}
                    </button>

                  ) : (

                    <p className="listing-protected-note">
                      {item.status === "Completed"
                        ? "Completed listing retained for your history."
                        : "This listing is reserved for an ongoing transaction."}
                    </p>

                  )}

                </div>

              </article>

            ))}

          </div>

        )}

      </section>

    </main>
  );
}

export default MyListings;