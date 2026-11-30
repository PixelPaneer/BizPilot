import { useState } from "react";
import { HelpCircle, Pencil, Plus, Trash2 } from "lucide-react";
import "./UpdateFAQs.css";

const sampleFAQs = {
  English: [
    {
      id: 1,
      question: "How do I add a new product?",
      answer:
        "Open Inventory Management, click Add Product, enter the product details, and save."
    },
    {
      id: 2,
      question: "How can I view my business reports?",
      answer:
        "Open Business Analytics to review your available sales and performance reports."
    }
  ],
  Hindi: [
    {
      id: 1,
      question: "मैं नया उत्पाद कैसे जोड़ूँ?",
      answer:
        "इन्वेंटरी प्रबंधन खोलें, उत्पाद जोड़ें पर क्लिक करें, उत्पाद की जानकारी भरें और सेव करें।"
    },
    {
      id: 2,
      question: "मैं अपनी व्यवसाय रिपोर्ट कैसे देखूँ?",
      answer:
        "उपलब्ध बिक्री और प्रदर्शन रिपोर्ट देखने के लिए बिज़नेस एनालिटिक्स खोलें।"
    }
  ],
  Hinglish: [
    {
      id: 1,
      question: "Naya product kaise add karoon?",
      answer:
        "Inventory Management kholein, Add Product par click karein, product details daalein aur save karein."
    },
    {
      id: 2,
      question: "Business reports kaise dekh sakta hoon?",
      answer:
        "Sales aur performance reports dekhne ke liye Business Analytics kholein."
    }
  ]
};

const translations = {
  English: {
    title: "Update FAQs",
    description: "Manage the frequently asked questions for your business.",
    add: "Add New FAQ",
    addTitle: "Add New FAQ",
    editTitle: "Edit FAQ",
    question: "Question",
    answer: "Answer",
    questionPlaceholder: "Enter a question",
    answerPlaceholder: "Enter the answer",
    validation: "Question and answer are required.",
    cancel: "Cancel",
    save: "Save",
    update: "Update",
    edit: "Edit",
    delete: "Delete",
    confirmDelete: "Are you sure you want to delete this FAQ?",
    empty: "No FAQs yet. Add one to get started.",
    saveError: "Unable to save FAQ changes."
  },
  Hindi: {
    title: "अक्सर पूछे जाने वाले प्रश्न अपडेट करें",
    description: "अपने व्यवसाय के अक्सर पूछे जाने वाले प्रश्न प्रबंधित करें।",
    add: "नया प्रश्न जोड़ें",
    addTitle: "नया प्रश्न जोड़ें",
    editTitle: "प्रश्न संपादित करें",
    question: "प्रश्न",
    answer: "उत्तर",
    questionPlaceholder: "प्रश्न लिखें",
    answerPlaceholder: "उत्तर लिखें",
    validation: "प्रश्न और उत्तर दोनों आवश्यक हैं।",
    cancel: "रद्द करें",
    save: "सेव करें",
    update: "अपडेट करें",
    edit: "संपादित करें",
    delete: "हटाएँ",
    confirmDelete: "क्या आप इस प्रश्न को हटाना चाहते हैं?",
    empty: "अभी कोई प्रश्न नहीं है। शुरू करने के लिए एक जोड़ें।",
    saveError: "प्रश्न सेव नहीं हो पाए।"
  },
  Hinglish: {
    title: "FAQs Update Karein",
    description: "Apne business ke frequently asked questions manage karein.",
    add: "Naya FAQ Add Karein",
    addTitle: "Naya FAQ Add Karein",
    editTitle: "FAQ Edit Karein",
    question: "Question",
    answer: "Answer",
    questionPlaceholder: "Question likhein",
    answerPlaceholder: "Answer likhein",
    validation: "Question aur answer dono zaroori hain.",
    cancel: "Cancel Karein",
    save: "Save Karein",
    update: "Update Karein",
    edit: "Edit Karein",
    delete: "Delete Karein",
    confirmDelete: "Kya aap is FAQ ko delete karna chahte hain?",
    empty: "Abhi koi FAQ nahi hai. Shuru karne ke liye ek add karein.",
    saveError: "FAQ changes save nahi ho paaye."
  }
};

const getSavedFAQs = (language) => {
  try {
    const saved = localStorage.getItem("bizpilot-faqs");
    if (!saved) return sampleFAQs[language] || sampleFAQs.English;

    const parsed = JSON.parse(saved);
    if (
      !Array.isArray(parsed) ||
      parsed.some(
        (faq) =>
          !faq ||
          (typeof faq.id !== "number" && typeof faq.id !== "string") ||
          typeof faq.question !== "string" ||
          typeof faq.answer !== "string"
      )
    ) {
      return sampleFAQs[language] || sampleFAQs.English;
    }

    return parsed;
  } catch (error) {
    console.error("Unable to read FAQs from local storage.", error);
    return sampleFAQs[language] || sampleFAQs.English;
  }
};

function UpdateFAQs({ language = "English" }) {
  const t = translations[language] || translations.English;
  const [faqs, setFaqs] = useState(() => getSavedFAQs(language));
  const [editingId, setEditingId] = useState(null);
  const [formOpen, setFormOpen] = useState(false);
  const [question, setQuestion] = useState("");
  const [answer, setAnswer] = useState("");
  const [validationMessage, setValidationMessage] = useState("");

  const resetForm = () => {
    setEditingId(null);
    setFormOpen(false);
    setQuestion("");
    setAnswer("");
    setValidationMessage("");
  };

  const openNewFAQ = () => {
    setEditingId(null);
    setQuestion("");
    setAnswer("");
    setValidationMessage("");
    setFormOpen(true);
  };

  const openEditFAQ = (faq) => {
    setEditingId(faq.id);
    setQuestion(faq.question);
    setAnswer(faq.answer);
    setValidationMessage("");
    setFormOpen(true);
  };

  const saveFAQs = (nextFAQs) => {
    try {
      localStorage.setItem("bizpilot-faqs", JSON.stringify(nextFAQs));
      setFaqs(nextFAQs);
      return true;
    } catch (error) {
      console.error("Unable to save FAQs.", error);
      setValidationMessage(t.saveError);
      return false;
    }
  };

  const handleSubmit = (event) => {
    event.preventDefault();

    const trimmedQuestion = question.trim();
    const trimmedAnswer = answer.trim();

    if (!trimmedQuestion || !trimmedAnswer) {
      setValidationMessage(t.validation);
      return;
    }

    const nextFAQs =
      editingId === null
        ? [
            ...faqs,
            {
              id: Date.now(),
              question: trimmedQuestion,
              answer: trimmedAnswer
            }
          ]
        : faqs.map((faq) =>
            faq.id === editingId
              ? { ...faq, question: trimmedQuestion, answer: trimmedAnswer }
              : faq
          );

    if (saveFAQs(nextFAQs)) resetForm();
  };

  const handleDelete = (id) => {
    if (!window.confirm(t.confirmDelete)) return;

    const nextFAQs = faqs.filter((faq) => faq.id !== id);
    if (saveFAQs(nextFAQs) && editingId === id) resetForm();
  };

  return (
    <section className="update-faqs">
      <header className="update-faqs-heading">
        <div className="update-faqs-intro">
          <div className="update-faqs-icon">
            <HelpCircle size={22} />
          </div>
          <div>
            <h2>{t.title}</h2>
            <p>{t.description}</p>
          </div>
        </div>

        {!formOpen && (
          <button
            type="button"
            className="update-faqs-add-btn"
            onClick={openNewFAQ}
          >
            <Plus size={16} />
            {t.add}
          </button>
        )}
      </header>

      {formOpen && (
        <form className="update-faqs-form" onSubmit={handleSubmit}>
          <h3>{editingId === null ? t.addTitle : t.editTitle}</h3>

          <div className="update-faqs-field">
            <label htmlFor="faq-question">{t.question}</label>
            <input
              id="faq-question"
              type="text"
              value={question}
              onChange={(event) => setQuestion(event.target.value)}
              placeholder={t.questionPlaceholder}
              required
            />
          </div>

          <div className="update-faqs-field">
            <label htmlFor="faq-answer">{t.answer}</label>
            <textarea
              id="faq-answer"
              value={answer}
              onChange={(event) => setAnswer(event.target.value)}
              placeholder={t.answerPlaceholder}
              rows={4}
              required
            />
          </div>

          {validationMessage && (
            <p className="update-faqs-validation" role="alert">
              {validationMessage}
            </p>
          )}

          <div className="update-faqs-form-actions">
            <button
              type="button"
              className="update-faqs-cancel-btn"
              onClick={resetForm}
            >
              {t.cancel}
            </button>
            <button type="submit" className="update-faqs-submit-btn">
              {editingId === null ? t.save : t.update}
            </button>
          </div>
        </form>
      )}

      <div className="update-faqs-list">
        {faqs.length > 0 ? (
          faqs.map((faq) => (
            <article className="update-faq-card" key={faq.id}>
              <div className="update-faq-content">
                <h3>{faq.question}</h3>
                <p>{faq.answer}</p>
              </div>
              <div className="update-faq-actions">
                <button
                  type="button"
                  className="update-faq-edit-btn"
                  onClick={() => openEditFAQ(faq)}
                  aria-label={`${t.edit}: ${faq.question}`}
                >
                  <Pencil size={15} />
                  {t.edit}
                </button>
                <button
                  type="button"
                  className="update-faq-delete-btn"
                  onClick={() => handleDelete(faq.id)}
                  aria-label={`${t.delete}: ${faq.question}`}
                >
                  <Trash2 size={15} />
                  {t.delete}
                </button>
              </div>
            </article>
          ))
        ) : (
          <p className="update-faqs-empty">{t.empty}</p>
        )}
      </div>
    </section>
  );
}

export default UpdateFAQs;
