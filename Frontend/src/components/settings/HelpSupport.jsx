import { useState } from "react";
import {
  HelpCircle,
  ChevronDown,
  Search,
  MessageCircle
} from "lucide-react";
import { useAppTranslations } from "../../context/LanguageContext";
import "./HelpSupport.css";

const faqData = {
  English: [
    {
      category: "Inventory Management",
      questions: [
        {
          q: "How do I add a new product?",
          a: "Open Inventory Management, click Add Product, enter the product name, category, price and available quantity, then save the details."
        },
        {
          q: "How can I update product details?",
          a: "Go to Inventory Management, select the product you want to update, edit its details and save your changes."
        },
        {
          q: "What happens when stock becomes low?",
          a: "BizPilot can show low-stock alerts when a product reaches the configured minimum stock threshold. Make sure stock notifications are enabled in Settings."
        },
        {
          q: "How do I handle out-of-stock products?",
          a: "Check the product's available quantity in Inventory Management and update the stock after receiving new inventory."
        }
      ]
    },
    {
      category: "Sales & Analytics",
      questions: [
        {
          q: "How can I track my daily sales?",
          a: "Open Sales and Analytics to review available sales information and monitor your business performance."
        },
        {
          q: "How can I view business reports?",
          a: "Visit Sales and Analytics to view available reports. You can also configure your preferred report frequency in Settings → Notifications & Reports."
        }
      ]
    },
    {
      category: "Account & Settings",
      questions: [
        {
          q: "How do I update my business information?",
          a: "Open Settings → Business Profile, update your business name, owner details, contact information or address, and click Save Changes."
        },
        {
          q: "How can I enable notifications?",
          a: "Go to Settings → Notifications & Reports and enable the notification options you want, such as low-stock and out-of-stock alerts."
        },
        {
          q: "How do I change the language or theme?",
          a: "Open Settings → Language & Preferences. Select English, Hindi or Hinglish, choose Light or Dark theme, and save your preferences."
        },
        {
          q: "What should I do if I forget my password?",
          a: "Use the password recovery option on the login page. If password recovery is not available, contact your system administrator."
        },
        {
          q: "How can I manage account security?",
          a: "Visit Settings → Account & Security to review account information, password settings and two-factor authentication preferences."
        }
      ]
    }
  ],

  Hindi: [
    {
      category: "इन्वेंटरी प्रबंधन",
      questions: [
        {
          q: "नया प्रोडक्ट कैसे जोड़ें?",
          a: "इन्वेंटरी प्रबंधन खोलें, उत्पाद जोड़ें पर क्लिक करें, उत्पाद का नाम, श्रेणी, कीमत और उपलब्ध मात्रा भरें, फिर विवरण सेव करें।"
        },
        {
          q: "प्रोडक्ट की जानकारी कैसे बदलें?",
          a: "इन्वेंटरी प्रबंधन में उत्पाद चुनें, उसकी जानकारी संपादित करें और बदलाव सेव करें।"
        },
        {
          q: "स्टॉक कम होने पर क्या होगा?",
          a: "उत्पाद का स्टॉक तय न्यूनतम सीमा तक पहुँचने पर BizPilot कम-स्टॉक अलर्ट दिखा सकता है। सेटिंग्स में स्टॉक सूचनाएँ चालू रखें।"
        },
        {
          q: "स्टॉक खत्म होने पर क्या करें?",
          a: "इन्वेंटरी प्रबंधन में उपलब्ध मात्रा जाँचें और नया स्टॉक आने पर मात्रा अपडेट करें।"
        }
      ]
    },
    {
      category: "बिक्री और विश्लेषण",
      questions: [
        {
          q: "रोजाना की बिक्री कैसे देखें?",
          a: "बिक्री और विश्लेषण खोलें और उपलब्ध बिक्री की जानकारी देखकर अपने व्यवसाय का प्रदर्शन जानें।"
        },
        {
          q: "बिजनेस रिपोर्ट कैसे देखें?",
          a: "बिक्री और विश्लेषण में उपलब्ध रिपोर्ट देखें। सेटिंग्स → सूचनाएँ और रिपोर्ट में रिपोर्ट कितनी बार चाहिए, यह भी चुन सकते हैं।"
        }
      ]
    },
    {
      category: "खाता और सेटिंग्स",
      questions: [
        {
          q: "बिजनेस की जानकारी कैसे अपडेट करें?",
          a: "सेटिंग्स → व्यवसाय प्रोफ़ाइल में जाकर व्यवसाय का नाम, मालिक की जानकारी, संपर्क विवरण या पता अपडेट करें, फिर बदलाव सेव करें।"
        },
        {
          q: "नोटिफिकेशन कैसे चालू करें?",
          a: "सेटिंग्स → सूचनाएँ और रिपोर्ट में जाकर कम-स्टॉक और स्टॉक खत्म होने की सूचनाएँ चालू करें।"
        },
        {
          q: "भाषा या थीम कैसे बदलें?",
          a: "सेटिंग्स → भाषा और प्राथमिकताएँ में जाकर English, Hindi या Hinglish और लाइट या डार्क थीम चुनें, फिर प्राथमिकताएँ सेव करें।"
        },
        {
          q: "पासवर्ड भूलने पर क्या करें?",
          a: "लॉगिन पेज पर पासवर्ड रिकवरी विकल्प इस्तेमाल करें। विकल्प उपलब्ध न होने पर सिस्टम एडमिनिस्ट्रेटर से संपर्क करें।"
        },
        {
          q: "अकाउंट की सुरक्षा कैसे मैनेज करें?",
          a: "सेटिंग्स → खाता और सुरक्षा में जाकर खाता जानकारी, पासवर्ड सेटिंग और द्वि-कारक प्रमाणीकरण की प्राथमिकताएँ देखें।"
        }
      ]
    }
  ],

  Hinglish: [
    {
      category: "Inventory ka management",
      questions: [
        {
          q: "Naya product kaise add karein?",
          a: "Inventory page kholein, Product Add Karein button par click karein, product ka naam, category, price aur available quantity fill karke save karein."
        },
        {
          q: "Product ki details kaise update karein?",
          a: "Inventory page par product select karein, uski details update karke changes save karein."
        },
        {
          q: "Stock low hone par kya hoga?",
          a: "Product ka stock minimum level tak aane par BizPilot low-stock alert dikha sakta hai. Settings mein stock notifications on rakhein."
        },
        {
          q: "Stock khatam hone par kya karein?",
          a: "Inventory page par available quantity check karein, aur naya stock aane par quantity update karein."
        }
      ]
    },
    {
      category: "Sales aur Analytics",
      questions: [
        {
          q: "Daily sales kaise track karein?",
          a: "Analytics page kholkar available sales information dekhein aur business performance track karein."
        },
        {
          q: "Business reports kaise dekhein?",
          a: "Analytics page par available reports dekhein. Settings mein Notifications & Reports ke andar report frequency set karein."
        }
      ]
    },
    {
      category: "Account aur Settings",
      questions: [
        {
          q: "Business information kaise update karein?",
          a: "Settings mein Business Profile kholkar business name, owner details, contact information ya address update karein, phir changes save karein."
        },
        {
          q: "Notifications kaise enable karein?",
          a: "Settings mein Notifications & Reports kholkar low-stock aur out-of-stock alerts on karein."
        },
        {
          q: "Language ya theme kaise change karein?",
          a: "Settings mein Language & Preferences kholkar English, Hindi ya Hinglish language aur Light ya Dark theme select karke save karein."
        },
        {
          q: "Password bhool jaane par kya karein?",
          a: "Login page par password recovery option use karein. Option na mile toh system administrator se contact karein."
        },
        {
          q: "Account security kaise manage karein?",
          a: "Settings mein Account & Security kholkar account information, password settings aur two-factor authentication preferences manage karein."
        }
      ]
    }
  ]
};

function HelpSupport({ language = "English" }) {
  const [activeQuestion, setActiveQuestion] = useState(null);
  const [searchTerm, setSearchTerm] = useState("");
  const t = useAppTranslations().help;

  const data = faqData[language] || faqData.English;

  const filteredData = data
    .map((section) => ({
      ...section,
      questions: section.questions.filter((item) =>
        `${item.q} ${item.a}`
          .toLowerCase()
          .includes(searchTerm.toLowerCase())
      )
    }))
    .filter((section) => section.questions.length > 0);

  return (
    <div className="help-support-page">
      <div className="help-support-heading">
        <div className="help-heading-icon">
          <HelpCircle size={25} />
        </div>

        <h2>{t.title}</h2>
        <p>{t.subtitle}</p>
      </div>

      <div className="help-search">
        <Search size={18} />
        <input
          type="text"
          aria-label={t.search}
          placeholder={t.search}
          value={searchTerm}
          onChange={(e) => {
            setSearchTerm(e.target.value);
            setActiveQuestion(null);
          }}
        />
      </div>

      <div className="faq-sections">
        {filteredData.length > 0 ? (
          filteredData.map((section, sectionIndex) => (
            <section className="faq-category" key={section.category}>
              <h3>{section.category}</h3>

              {section.questions.map((item, questionIndex) => {
                const questionId = `${sectionIndex}-${questionIndex}`;
                const isOpen = activeQuestion === questionId;

                return (
                  <div
                    className={`faq-item ${isOpen ? "open" : ""}`}
                    key={questionId}
                  >
                    <button
                      className="faq-question"
                      onClick={() =>
                        setActiveQuestion(isOpen ? null : questionId)
                      }
                      aria-expanded={isOpen}
                    >
                      <span>{item.q}</span>
                      <ChevronDown
                        size={18}
                        className={isOpen ? "rotated" : ""}
                      />
                    </button>

                    {isOpen && (
                      <div className="faq-answer">
                        {item.a}
                      </div>
                    )}
                  </div>
                );
              })}
            </section>
          ))
        ) : (
          <div className="faq-empty">
            {t.noResults}
          </div>
        )}
      </div>

      <div className="help-contact-card">
        <div className="help-contact-icon">
          <MessageCircle size={21} />
        </div>

        <div>
          <h3>{t.stillNeedHelp}</h3>
          <p>{t.contactSupport}</p>
        </div>
      </div>
    </div>
  );
}

export default HelpSupport;