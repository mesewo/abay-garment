import { useState } from "react";
import axios from "axios";
import { FaMapMarkerAlt, FaPhone, FaEnvelope, FaClock } from "react-icons/fa";
import StoreLocationsMap from "@/components/shopping-view/StoreLocationsMap";
import { Button } from "@/components/ui/button";
import { useToast } from "@/components/ui/use-toast";

export default function ContactPage() {
  const { toast } = useToast();
  const [submitting, setSubmitting] = useState(false);
  const [form, setForm] = useState({
    name: "",
    email: "",
    subject: "",
    message: "",
  });

  async function handleSubmit(event) {
    event.preventDefault();
    setSubmitting(true);
    try {
      await axios.post("/api/shop/contact", form);
      setForm({ name: "", email: "", subject: "", message: "" });
      toast({
        title: "Message sent",
        description: "Our admin and factory team will follow up.",
      });
    } catch (error) {
      toast({
        title: "Message could not be sent",
        description: error.response?.data?.message || "Please try again later.",
        variant: "destructive",
      });
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="bg-gray-50 min-h-screen py-12">
      <div className="container mx-auto px-4">
        {/* Header */}
        <div className="text-center mb-16">
          <h1 className="text-4xl md:text-5xl font-bold text-gray-900 mb-4">
            Contact Us
          </h1>
          <p className="text-xl text-gray-600 max-w-3xl mx-auto">
            We'd love to hear from you! Reach out for inquiries, support, or
            wholesale opportunities.
          </p>
        </div>

        <div className="max-w-6xl mx-auto">
          {/* Contact Cards */}
          <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-6 mb-16">
            {[
              {
                icon: <FaMapMarkerAlt className="text-2xl" />,
                title: "Our Location",
                content: "Kebele 20, Industrial Zone, Gondar, Ethiopia",
                link: `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent("Abay Garment Factory, kebele 20, Industrial Zone, Gondar, Ethiopia")}`,
                linkText: "View on Map",
              },
              {
                icon: <FaPhone className="text-2xl" />,
                title: "Call Us",
                content: "+251 911 234 567",
                link: "tel:+251911234567",
                linkText: "Call Now",
              },
              {
                icon: <FaEnvelope className="text-2xl" />,
                title: "Email Us",
                content: "info@abaygarment.com",
                link: "mailto:info@abaygarment.com",
                linkText: "Send Email",
              },
              {
                icon: <FaClock className="text-2xl" />,
                title: "Working Hours",
                content: "Mon-Fri: 9AM - 6PM\nSat: 10AM - 4PM",
                link: "",
                linkText: "",
              },
            ].map((item, index) => (
              <div
                key={index}
                className="bg-white p-6 rounded-xl shadow-sm hover:shadow-md transition-shadow"
              >
                <div className="text-blue-600 mb-4">{item.icon}</div>
                <h3 className="text-xl font-semibold mb-2">{item.title}</h3>
                <p className="text-gray-600 mb-4 whitespace-pre-line">
                  {item.content}
                </p>
                {item.link && (
                  <a
                    href={item.link}
                    className="text-blue-600 hover:underline font-medium"
                  >
                    {item.linkText}
                  </a>
                )}
              </div>
            ))}
          </div>

          {/* Contact Form + Map */}
          <div className="grid lg:grid-cols-2 gap-12">
            {/* Contact Form */}
            <div className="bg-white rounded-xl shadow-sm p-8">
              <h2 className="text-2xl font-bold mb-6">Send Us a Message</h2>
              <form className="space-y-4" onSubmit={handleSubmit}>
                <div className="grid sm:grid-cols-2 gap-4">
                  <div>
                    <label
                      htmlFor="name"
                      className="block text-sm font-medium text-gray-700 mb-1"
                    >
                      Your Name
                    </label>
                    <input
                      type="text"
                      id="name"
                      required
                      maxLength={120}
                      value={form.name}
                      onChange={(event) =>
                        setForm({ ...form, name: event.target.value })
                      }
                      className="w-full px-4 py-2 border rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                      placeholder="Full Name"
                    />
                  </div>
                  <div>
                    <label
                      htmlFor="email"
                      className="block text-sm font-medium text-gray-700 mb-1"
                    >
                      Email Address
                    </label>
                    <input
                      type="email"
                      id="email"
                      required
                      maxLength={254}
                      value={form.email}
                      onChange={(event) =>
                        setForm({ ...form, email: event.target.value })
                      }
                      className="w-full px-4 py-2 border rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                      placeholder="your@email.com"
                    />
                  </div>
                </div>
                <div>
                  <label
                    htmlFor="subject"
                    className="block text-sm font-medium text-gray-700 mb-1"
                  >
                    Subject
                  </label>
                  <input
                    type="text"
                    id="subject"
                    required
                    maxLength={160}
                    value={form.subject}
                    onChange={(event) =>
                      setForm({ ...form, subject: event.target.value })
                    }
                    className="w-full px-4 py-2 border rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                    placeholder="What's this about?"
                  />
                </div>
                <div>
                  <label
                    htmlFor="message"
                    className="block text-sm font-medium text-gray-700 mb-1"
                  >
                    Message
                  </label>
                  <textarea
                    id="message"
                    rows="4"
                    required
                    maxLength={5000}
                    value={form.message}
                    onChange={(event) =>
                      setForm({ ...form, message: event.target.value })
                    }
                    className="w-full px-4 py-2 border rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                    placeholder="Your message here..."
                  ></textarea>
                </div>
                <Button type="submit" disabled={submitting}>
                  {submitting ? "Sending..." : "Send Message"}
                </Button>
              </form>
            </div>

            {/* Map */}
            <div className="bg-white rounded-xl shadow-sm overflow-hidden">
              <div className="p-6">
                <StoreLocationsMap
                  title="Factory & Store Locations"
                  mapHeightClassName="h-[400px]"
                />
              </div>
            </div>
          </div>

          {/* FAQ Section */}
          <div className="mt-16 bg-white rounded-xl shadow-sm p-8">
            <h2 className="text-2xl font-bold mb-6">
              Frequently Asked Questions
            </h2>
            <div className="space-y-4">
              {[
                {
                  question: "How long does shipping take?",
                  answer:
                    "Domestic orders typically arrive in 2-3 business days. International shipping takes 7-14 business days depending on destination.",
                },
                {
                  question: "Do you offer custom sizing?",
                  answer:
                    "Yes! We can customize any garment to your measurements. Please allow an additional 3-5 business days for custom orders.",
                },
                {
                  question: "What payment methods do you accept?",
                  answer:
                    "We accept all major credit cards, PayPal, and Ethiopian mobile payment options like Telebirr and CBE Birr.",
                },
                {
                  question: "How do I care for my abay garment?",
                  answer:
                    "We recommend hand washing in cold water with mild detergent. Lay flat to dry and iron on low heat if needed.",
                },
              ].map((item, index) => (
                <div key={index} className="border-b pb-4">
                  <h3 className="text-lg font-semibold mb-2">
                    {item.question}
                  </h3>
                  <p className="text-gray-600">{item.answer}</p>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
