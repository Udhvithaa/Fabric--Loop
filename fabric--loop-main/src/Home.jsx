import "./App.css";
import { useNavigate } from "react-router-dom";
import { useState } from "react";

function Home() {
  const navigate = useNavigate();

  const [profileOpen, setProfileOpen] = useState(false);

  const user = JSON.parse(localStorage.getItem("user") || "null");

  const goToPage = (page) => {
    setProfileOpen(false);
    navigate(page);
  };

  const handleLogout = () => {
    localStorage.removeItem("token");
    localStorage.removeItem("user");
    setProfileOpen(false);
    navigate("/login");
  };

  return (
    <div className="site">

      {/* NAVBAR */}
      <header className="navbar">
        <div className="brand">
          <div className="brand-icon">↻</div>
          <div>
            <h2>FABRIC LOOP</h2>
            <span>GIVE CLOTHES A SECOND LIFE</span>
          </div>
        </div>

        <nav>
          <a className="active" href="#home">Home</a>
          <a href="#loop">The Loop</a>
          <a href="#explore">Explore</a>
          <a href="#impact">Impact</a>
        </nav>

        <div className="nav-actions">

          {user ? (
            <div className="profile-container">

              <button
                className="profile-btn"
                onClick={() => setProfileOpen(!profileOpen)}
              >
                <span className="profile-icon">👤</span>
                <span>My Profile</span>
                <span className="profile-arrow">
                  {profileOpen ? "⌃" : "⌄"}
                </span>
              </button>

              {profileOpen && (
                <div className="profile-dropdown">

                  {/* PROFILE INFORMATION */}
                  <div className="profile-info">
                    <div className="profile-avatar">👤</div>
                    <strong>{user.name}</strong>
                    <span>{user.email}</span>
                  </div>

                  {/* MY LISTINGS */}
                  <button
                    onClick={() => goToPage("/my-listings")}
                  >
                    <span>♧</span>
                    My Listings
                  </button>

                  {/* SWAP REQUESTS */}
                  <button
                    onClick={() => goToPage("/swap-requests")}
                  >
                    <span>↔</span>
                    Swap Requests
                  </button>

                  {/* DONATION REQUESTS */}
                  <button
                    onClick={() => goToPage("/donation-requests")}
                  >
                    <span>♥</span>
                    Donation Requests
                  </button>

                  {/* RENTAL REQUESTS */}
                  <button
                    onClick={() => goToPage("/rental-requests")}
                  >
                    <span>♧</span>
                    Rental Requests
                  </button>

                  {/* PURCHASE REQUESTS */}
                  <button
                    onClick={() => goToPage("/resell-requests")}
                  >
                    <span>₹</span>
                    Purchase Requests
                  </button>
                  
                  {/* LOGOUT */}
                  <button
                    onClick={handleLogout}
                    className="logout-option"
                  >
                    <span>↪</span>
                    Logout
                  </button>

                </div>
              )}

            </div>
          ) : (
            <>
              <button
                className="login-btn"
                onClick={() => goToPage("/login")}
              >
                Login
              </button>

              <button
                className="signup-btn"
                onClick={() => goToPage("/signup")}
              >
                Join the Loop ↗
              </button>
            </>
          )}

        </div>
      </header>

      <main id="home">

        {/* HERO SECTION */}
        <section className="hero">
          <div className="hero-content">

            <div className="small-label">
              <span></span>
              SUSTAINABLE FASHION PLATFORM
            </div>

            <h1>
              GIVE YOUR
              <br />
              CLOTHES
              <br />
              <em>A SECOND LIFE.</em>
            </h1>

            <p className="hero-description">
              Don't throw it away.
              <br />
              <strong>Loop it.</strong>
            </p>

            <div className="hero-buttons">

              <button
                className="main-btn"
                onClick={() =>
                  document.getElementById("loop")?.scrollIntoView({
                    behavior: "smooth",
                  })
                }
              >
                Start Your Loop ↗
              </button>

              <button
                className="outline-btn"
                onClick={() => goToPage("/browse")}
              >
                Explore Clothes ↗
              </button>

            </div>
          </div>

          {/* CLOTHING VISUAL */}
          <div className="hero-visual">

            <div className="circle circle-one"></div>
            <div className="circle circle-two"></div>

            <div className="floating-card card-one">
              <span>♻</span>
              <p>REUSE</p>
            </div>

            <div className="floating-card card-two">
              <span>👕</span>
              <p>SWAP</p>
            </div>

            <div className="floating-card card-three">
              <span>✦</span>
              <p>UPCYCLE</p>
            </div>

            <div className="clothing-shape">
              <div className="shirt">
                <div className="shirt-neck"></div>
              </div>

              <div className="jeans">
                <div></div>
                <div></div>
              </div>
            </div>

            <div className="visual-label">
              <span>01</span>
              CLOTHES
              <br />
              IN THE LOOP
            </div>

          </div>
        </section>

        {/* MOVING STRIP */}
        <div className="marquee">
          <div>
            DONATE <span>✦</span>
            SWAP <span>✦</span>
            RENT <span>✦</span>
            RESELL <span>✦</span>
            UPCYCLE <span>✦</span>
            DONATE <span>✦</span>
            SWAP <span>✦</span>
            RENT <span>✦</span>
            RESELL <span>✦</span>
            UPCYCLE <span>✦</span>
          </div>
        </div>

        {/* THE LOOP */}
        <section className="loop-section" id="loop">

          <div className="section-heading">
            <span>02 / THE LOOP</span>

            <h2>
              ONE CLOSET.
              <br />
              <em>MANY POSSIBILITIES.</em>
            </h2>
          </div>

          <p className="section-intro">
            Fabric Loop gives your clothes multiple ways to stay useful
            instead of ending up as textile waste.
          </p>

          <div className="loop-grid">

            {/* DONATE CARD */}
            <div className="loop-card donate">
              <div className="number">01</div>
              <div className="loop-icon">♥</div>
              <h3>Donate</h3>

              <p>
                Give clothes you no longer need to someone who does.
              </p>

              <button
                onClick={() =>
                  goToPage(
                    localStorage.getItem("token")
                      ? "/donate"
                      : "/login"
                  )
                }
              >
                Donate clothes ↗
              </button>
            </div>

            {/* SWAP CARD */}
            <div className="loop-card swap">
              <div className="number">02</div>
              <div className="loop-icon">↔</div>
              <h3>Swap</h3>

              <p>
                Exchange your clothes and discover something new.
              </p>

              <button onClick={() => goToPage("/swap")}>
                Explore swaps ↗
              </button>
            </div>

            {/* RENT CARD */}
            <div className="loop-card rent">
              <div className="number">03</div>
              <div className="loop-icon">♧</div>
              <h3>Rent</h3>

              <p>
                Wear something special without buying it permanently.
              </p>

              <button
                onClick={() =>
                  goToPage(
                    localStorage.getItem("token")
                      ? "/rent"
                      : "/login"
                  )
                }
              >
                Rent out clothes ↗
              </button>
            </div>

            {/* RESELL CARD */}
            <div className="loop-card resell">
              <div className="number">04</div>
              <div className="loop-icon">₹</div>
              <h3>Resell</h3>

              <p>
                Turn unused clothes into value while extending their life.
              </p>

              <button
                onClick={() =>
               goToPage(
               localStorage.getItem("token")
               ? "/resell"
               : "/login"
    )
  }
>
  Start reselling ↗
</button>
            </div>

            {/* UPCYCLE CARD */}
            <div className="loop-card upcycle">
              <div className="number">05</div>
              <div className="loop-icon">✦</div>
              <h3>Upcycle</h3>

              <p>
                Transform old clothes into something completely new.
              </p>

              <button onClick={() => goToPage("/upcycle")}>
                Discover ideas ↗
              </button>
            </div>

          </div>
        </section>

        {/* SDG IMPACT */}
        <section className="sdg-section" id="impact">

          <div className="section-heading light">
            <span>03 / SDG IMPACT</span>

            <h2>
              FASHION
              <br />
              <em>WITH PURPOSE.</em>
            </h2>
          </div>

          <div className="sdg-grid">

            <div className="sdg">
              <div className="sdg-number">12</div>
              <h3>Responsible Consumption</h3>

              <p>
                Reduce textile waste through reuse, swapping and responsible
                consumption.
              </p>
            </div>

            <div className="sdg">
              <div className="sdg-number">13</div>
              <h3>Climate Action</h3>

              <p>
                Extend clothing life and help reduce the environmental impact
                of fashion.
              </p>
            </div>

            <div className="sdg">
              <div className="sdg-number">11</div>
              <h3>Sustainable Communities</h3>

              <p>
                Build local communities around sharing, reuse and circular
                fashion.
              </p>
            </div>

          </div>
        </section>

        {/* CALL TO ACTION */}
        <section className="cta" id="explore">

          <div className="cta-circle">♻</div>

          <span>READY TO START?</span>

          <h2>
            DON'T LET YOUR
            <br />
            CLOTHES <em>GO TO WASTE.</em>
          </h2>

          <button
            className="main-btn"
            onClick={() => goToPage("/signup")}
          >
            Enter Fabric Loop ↗
          </button>

        </section>

        {/* FOOTER */}
        <footer>

          <div className="footer-brand">
            <div className="brand-icon">↻</div>
            <div>
              <h2>FABRIC LOOP</h2>
              <span>GIVE CLOTHES A SECOND LIFE</span>
            </div>
          </div>

          <div className="footer-links">
            <a href="#home">Home</a>
            <a href="/donate">Donate</a>
            <a href="/swap">Swap</a>
            <a href="/rent">Rent</a>
            <a href="/resell">Resell</a>
            <a href="/upcycle">Upcycle</a>

          <p>© 2026 Fabric Loop · Built for a circular future.</p>
         </div> 
        </footer>
      
      </main>
    </div>
  );
}

export default Home;