import { useState } from "react";
import { Link } from "react-router-dom";
import "./App.css";

const ideas = [
  {
    id: 1,
    category: "T-Shirts",
    title: "Reusable Tote Bag",
    from: "Old T-shirt",
    icon: "🛍️",
    difficulty: "Easy",
    description:
      "Transform an unused T-shirt into a reusable shopping bag by cutting the sleeves and tying the bottom."
  },
  {
    id: 2,
    category: "Denim",
    title: "Denim Sling Bag",
    from: "Old jeans",
    icon: "👖",
    difficulty: "Medium",
    description:
      "Turn old denim into a stylish sling bag using the fabric, pockets and waistband."
  },
  {
    id: 3,
    category: "Shirts",
    title: "Cushion Cover",
    from: "Old button-down shirt",
    icon: "🛋️",
    difficulty: "Easy",
    description:
      "Create a decorative cushion cover using the shirt fabric and its original buttons."
  },
  {
    id: 4,
    category: "Fabric Scraps",
    title: "Hair Scrunchies",
    from: "Leftover fabric",
    icon: "🎀",
    difficulty: "Easy",
    description:
      "Combine colourful fabric scraps with elastic to create reusable hair accessories."
  },
  {
    id: 5,
    category: "Sweaters",
    title: "Winter Mittens",
    from: "Old sweater",
    icon: "🧤",
    difficulty: "Medium",
    description:
      "Reuse soft sweater fabric to make comfortable mittens for colder days."
  },
  {
    id: 6,
    category: "Traditional Wear",
    title: "Patchwork Quilt",
    from: "Old sarees",
    icon: "🧵",
    difficulty: "Advanced",
    description:
      "Combine colourful saree fabrics into a beautiful patchwork quilt with a personal touch."
  },
  {
    id: 7,
    category: "Denim",
    title: "Pocket Organizer",
    from: "Old jeans",
    icon: "🗂️",
    difficulty: "Easy",
    description:
      "Reuse denim pockets to create a wall organizer for stationery, accessories and everyday essentials."
  },
  {
    id: 8,
    category: "T-Shirts",
    title: "Braided Floor Mat",
    from: "Old T-shirts",
    icon: "🧶",
    difficulty: "Medium",
    description:
      "Cut T-shirts into fabric strips, braid them together and stitch them into a colourful floor mat."
  },
  {
    id: 9,
    category: "Traditional Wear",
    title: "Decorative Table Runner",
    from: "Old dupatta",
    icon: "🌸",
    difficulty: "Easy",
    description:
      "Give an unused dupatta a new purpose as an elegant decorative table runner."
  },
  {
    id: 10,
    category: "Fabric Scraps",
    title: "Fabric Coasters",
    from: "Leftover cloth",
    icon: "☕",
    difficulty: "Easy",
    description:
      "Layer and stitch small fabric pieces together to create washable drink coasters."
  },
  {
    id: 11,
    category: "Shirts",
    title: "Kitchen Apron",
    from: "Old shirt",
    icon: "🍳",
    difficulty: "Medium",
    description:
      "Repurpose a large shirt into a practical kitchen apron with useful pockets."
  },
  {
    id: 12,
    category: "Sweaters",
    title: "Cosy Pet Bed",
    from: "Old sweater",
    icon: "🐾",
    difficulty: "Medium",
    description:
      "Stuff and stitch an old sweater into a soft resting place for your pet."
  }
];

const categories = [
  "All",
  "T-Shirts",
  "Denim",
  "Shirts",
  "Sweaters",
  "Traditional Wear",
  "Fabric Scraps"
];

function Upcycle() {
  const [category, setCategory] = useState("All");

  const filteredIdeas =
    category === "All"
      ? ideas
      : ideas.filter((idea) => idea.category === category);

  return (
    <main className="upcycle-page">

      {/* NAVBAR */}

      <nav className="upcycle-nav">

        <Link to="/" className="donate-logo">
          FABRIC<span>LOOP.</span>
        </Link>

        <div className="upcycle-nav-links">
          <Link to="/">Home</Link>
          <Link to="/browse">Explore ↗</Link>
        </div>

      </nav>

      {/* HERO SECTION */}

      <section className="upcycle-hero">

        <div className="upcycle-hero-content">

          <span className="upcycle-eyebrow">
            05 / REIMAGINE YOUR WARDROBE
          </span>

          <h1>
            OLD FABRIC.
            <br />
            <em>NEW POSSIBILITIES.</em>
          </h1>

          <p>
            Before you throw it away, imagine what it
            could become. Discover creative ways to
            give your old clothes a completely new life.
          </p>

          <a
            href="#upcycle-ideas"
            className="upcycle-explore-btn"
          >
            Discover Ideas ↓
          </a>

        </div>

        <div className="upcycle-hero-art">
          <span>✳</span>
          <p>REUSE.</p>
          <p>RECREATE.</p>
          <p>REIMAGINE.</p>
        </div>

      </section>

      {/* INFORMATION STRIP */}

      <section className="upcycle-info-strip">

        <div>
          <strong>12</strong>
          <span>Creative Ideas</span>
        </div>

        <div>
          <strong>6</strong>
          <span>Clothing Categories</span>
        </div>

        <div>
          <strong>∞</strong>
          <span>New Possibilities</span>
        </div>

      </section>

      {/* IDEAS GALLERY */}

      <section
        className="upcycle-content"
        id="upcycle-ideas"
      >

        <div className="upcycle-section-heading">

          <span>THE INSPIRATION GALLERY</span>

          <h2>
            Make something <em>new.</em>
          </h2>

          <p>
            Choose a clothing category and find inspiration
            for your next creative project.
          </p>

        </div>

        {/* CATEGORY FILTERS */}

        <div className="upcycle-filters">

          {categories.map((type) => (
            <button
              key={type}
              type="button"
              className={
                category === type ? "active" : ""
              }
              aria-pressed={category === type}
              onClick={() => setCategory(type)}
            >
              {type}
            </button>
          ))}

        </div>

        <p className="upcycle-results">
          Showing {filteredIdeas.length} creative ideas
        </p>

        {/* IDEA CARDS */}

        <div className="upcycle-grid">

          {filteredIdeas.map((idea) => (

            <article
              className="upcycle-card"
              key={idea.id}
            >

              <div className="upcycle-card-art">

                <span className="upcycle-card-number">
                  {String(idea.id).padStart(2, "0")}
                </span>

                <span className="upcycle-card-icon">
                  {idea.icon}
                </span>

                <span className="upcycle-art-label">
                  REIMAGINED
                </span>

              </div>

              <div className="upcycle-card-body">

                <div className="upcycle-card-tags">

                  <span>{idea.category}</span>

                  <span
                    className={
                      `upcycle-difficulty ${idea.difficulty.toLowerCase()}`
                    }
                  >
                    {idea.difficulty}
                  </span>

                </div>

                <h3>{idea.title}</h3>

                <p className="upcycle-transform">
                  {idea.from} → {idea.title}
                </p>

                <p className="upcycle-description">
                  {idea.description}
                </p>

              </div>

            </article>

          ))}

        </div>

      </section>

      {/* BOTTOM BANNER */}

      <section className="upcycle-banner">

        <span>♻</span>

        <h2>
          Waste less. <em>Create more.</em>
        </h2>

        <p>
          Every piece of fabric has the potential
          for another story.
        </p>

        <Link to="/">
          Explore the Fabric Loop ↗
        </Link>

      </section>

      <footer className="upcycle-footer">
        © 2026 Fabric Loop · Built for a circular future.
      </footer>

    </main>
  );
}

export default Upcycle;