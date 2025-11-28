'use client'

import { useState } from 'react';
import { Mail, Phone, MapPin, Clock, Send, MessageCircle, HelpCircle, Users, Building2, Globe, CheckCircle } from 'lucide-react';

export default function ContactPage() {
  const [formData, setFormData] = useState({
    name: '',
    email: '',
    subject: '',
    category: 'general',
    message: ''
  });
  const [isSubmitted, setIsSubmitted] = useState(false);

  const handleInputChange = (e) => {
    setFormData({
      ...formData,
      [e.target.name]: e.target.value
    });
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    // Here you would typically send the form data to your backend
    console.log('Form submitted:', formData);
    setIsSubmitted(true);
    
    // Reset form after 3 seconds
    setTimeout(() => {
      setIsSubmitted(false);
      setFormData({
        name: '',
        email: '',
        subject: '',
        category: 'general',
        message: ''
      });
    }, 3000);
  };

  const contactMethods = [
    {
      icon: <Mail className="w-8 h-8" />,
      title: 'Email Support',
      description: 'Get help with courses, technical issues, or general inquiries',
      contact: 'support@techlinage.com',
      responseTime: '24-48 hours',
      color: 'from-blue-400 to-blue-600'
    },
    {
      icon: <Phone className="w-8 h-8" />,
      title: 'Phone Support',
      description: 'Speak directly with our support team',
      contact: '+1 (555) 123-4567',
      responseTime: 'Mon-Fri, 9AM-6PM EST',
      color: 'from-green-400 to-green-600'
    },
    {
      icon: <MessageCircle className="w-8 h-8" />,
      title: 'Live Chat',
      description: 'Get instant help through our live chat system',
      contact: 'Available on platform',
      responseTime: 'Real-time response',
      color: 'from-purple-400 to-purple-600'
    }
  ];

  const departments = [
    {
      icon: <HelpCircle className="w-6 h-6" />,
      title: 'General Support',
      description: 'Course access, account issues, billing questions',
      email: 'support@techlinage.com'
    },
    {
      icon: <Users className="w-6 h-6" />,
      title: 'Student Success',
      description: 'Learning guidance, career advice, mentorship',
      email: 'success@techlinage.com'
    },
    {
      icon: <Building2 className="w-6 h-6" />,
      title: 'Business & Enterprise',
      description: 'Corporate training, bulk licenses, partnerships',
      email: 'business@techlinage.com'
    },
    {
      icon: <Globe className="w-6 h-6" />,
      title: 'Media & Press',
      description: 'Press inquiries, media kits, company information',
      email: 'press@techlinage.com'
    }
  ];

  const officeLocations = [
    {
      city: 'San Francisco',
      address: '123 Tech Street, Suite 400',
      postal: 'San Francisco, CA 94105',
      phone: '+1 (555) 123-4567',
      isHeadquarters: true
    },
    {
      city: 'New York',
      address: '456 Learning Ave, Floor 12',
      postal: 'New York, NY 10001',
      phone: '+1 (555) 234-5678',
      isHeadquarters: false
    },
    {
      city: 'London',
      address: '789 Education Lane',
      postal: 'London, UK EC1A 1BB',
      phone: '+44 20 7123 4567',
      isHeadquarters: false
    }
  ];

  const faqItems = [
    {
      question: 'How do I reset my password?',
      answer: 'You can reset your password by clicking the "Forgot Password" link on the login page and following the instructions sent to your email.'
    },
    {
      question: 'Can I get a refund for my course?',
      answer: 'Yes, we offer a 30-day money-back guarantee for all courses. Contact our support team to process your refund request.'
    },
    {
      question: 'How do I access my certificates?',
      answer: 'Once you complete a course, your certificate will be available in your profile under the "Certificates" section.'
    },
    {
      question: 'Do you offer corporate training?',
      answer: 'Yes, we provide customized corporate training solutions. Contact our business team for more information about enterprise packages.'
    }
  ];

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-900 via-purple-900 to-slate-900">
      {/* Hero Section */}
      <section className="relative py-24 px-4 overflow-hidden">
        <div className="absolute inset-0 bg-gradient-to-r from-blue-600/20 to-purple-600/20 backdrop-blur-3xl"></div>
        <div className="relative max-w-4xl mx-auto text-center">
          <div className="inline-flex items-center px-4 py-2 bg-white/10 rounded-full text-sm font-medium text-white mb-6 backdrop-blur-sm">
            <MessageCircle className="w-4 h-4 mr-2 text-blue-400" />
            We're here to help
          </div>
          <h1 className="text-5xl md:text-6xl font-bold text-white mb-6 leading-tight">
            Get in <span className="bg-gradient-to-r from-blue-400 to-purple-400 bg-clip-text text-transparent">Touch</span>
          </h1>
          <p className="text-xl text-gray-300 mb-8 leading-relaxed">
            Have questions about our courses, need technical support, or want to partner with us? 
            We'd love to hear from you and help you succeed in your learning journey.
          </p>
        </div>
      </section>

      {/* Contact Methods */}
      <section className="py-16 px-4">
        <div className="max-w-6xl mx-auto">
          <div className="text-center mb-12">
            <h2 className="text-4xl font-bold text-white mb-4">Choose How to Reach Us</h2>
            <p className="text-xl text-gray-300">Multiple ways to get the support you need, when you need it.</p>
          </div>
          
          <div className="grid md:grid-cols-3 gap-8">
            {contactMethods.map((method, index) => (
              <div key={index} className="group bg-white/10 backdrop-blur-sm rounded-2xl p-8 border border-white/10 hover:bg-white/15 transition-all duration-300 hover:transform hover:-translate-y-2">
                <div className={`inline-flex p-4 rounded-2xl bg-gradient-to-r ${method.color} mb-6 group-hover:scale-110 transition-transform duration-300`}>
                  <div className="text-white">
                    {method.icon}
                  </div>
                </div>
                <h3 className="text-2xl font-bold text-white mb-3">{method.title}</h3>
                <p className="text-gray-300 mb-4">{method.description}</p>
                <div className="text-blue-400 font-semibold mb-2">{method.contact}</div>
                <div className="text-sm text-gray-400">{method.responseTime}</div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Contact Form */}
      <section className="py-16 px-4 bg-white/5 backdrop-blur-sm">
        <div className="max-w-4xl mx-auto">
          <div className="text-center mb-12">
            <h2 className="text-4xl font-bold text-white mb-4">Send Us a Message</h2>
            <p className="text-xl text-gray-300">Fill out the form below and we'll get back to you as soon as possible.</p>
          </div>
          
          <div className="bg-white/10 backdrop-blur-sm rounded-3xl p-8 border border-white/10">
            {isSubmitted ? (
              <div className="text-center">
                <CheckCircle className="w-16 h-16 text-green-400 mx-auto mb-6" />
                <h3 className="text-2xl font-bold text-white mb-4">Message Sent Successfully!</h3>
                <p className="text-gray-300">Thank you for contacting us. We'll get back to you within 24-48 hours.</p>
              </div>
            ) : (
              <form onSubmit={handleSubmit} className="space-y-6">
                <div className="grid md:grid-cols-2 gap-6">
                  <div>
                    <label className="block text-sm font-semibold text-white mb-2">Full Name *</label>
                    <input
                      type="text"
                      name="name"
                      value={formData.name}
                      onChange={handleInputChange}
                      required
                      className="w-full px-4 py-3 bg-white/10 border border-white/20 rounded-xl text-white placeholder-gray-400 focus:outline-none focus:border-blue-400 focus:bg-white/15 transition-all duration-300"
                      placeholder="Enter your full name"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-semibold text-white mb-2">Email Address *</label>
                    <input
                      type="email"
                      name="email"
                      value={formData.email}
                      onChange={handleInputChange}
                      required
                      className="w-full px-4 py-3 bg-white/10 border border-white/20 rounded-xl text-white placeholder-gray-400 focus:outline-none focus:border-blue-400 focus:bg-white/15 transition-all duration-300"
                      placeholder="Enter your email address"
                    />
                  </div>
                </div>
                
                <div className="grid md:grid-cols-2 gap-6">
                  <div>
                    <label className="block text-sm font-semibold text-white mb-2">Subject *</label>
                    <input
                      type="text"
                      name="subject"
                      value={formData.subject}
                      onChange={handleInputChange}
                      required
                      className="w-full px-4 py-3 bg-white/10 border border-white/20 rounded-xl text-white placeholder-gray-400 focus:outline-none focus:border-blue-400 focus:bg-white/15 transition-all duration-300"
                      placeholder="What's this about?"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-semibold text-white mb-2">Category</label>
                    <select
                      name="category"
                      value={formData.category}
                      onChange={handleInputChange}
                      className="w-full px-4 py-3 bg-white/10 border border-white/20 rounded-xl text-white focus:outline-none focus:border-blue-400 focus:bg-white/15 transition-all duration-300"
                    >
                      <option value="general">General Inquiry</option>
                      <option value="support">Technical Support</option>
                      <option value="billing">Billing Question</option>
                      <option value="partnership">Partnership</option>
                      <option value="feedback">Feedback</option>
                    </select>
                  </div>
                </div>
                
                <div>
                  <label className="block text-sm font-semibold text-white mb-2">Message *</label>
                  <textarea
                    name="message"
                    value={formData.message}
                    onChange={handleInputChange}
                    required
                    rows={6}
                    className="w-full px-4 py-3 bg-white/10 border border-white/20 rounded-xl text-white placeholder-gray-400 focus:outline-none focus:border-blue-400 focus:bg-white/15 transition-all duration-300 resize-none"
                    placeholder="Tell us more about your inquiry..."
                  />
                </div>
                
                <button
                  type="submit"
                  className="w-full px-8 py-4 bg-gradient-to-r from-blue-600 to-purple-600 text-white rounded-xl font-semibold hover:from-blue-700 hover:to-purple-700 transform hover:scale-105 transition-all duration-300 shadow-lg hover:shadow-xl flex items-center justify-center"
                >
                  <Send className="w-5 h-5 mr-2" />
                  Send Message
                </button>
              </form>
            )}
          </div>
        </div>
      </section>

      {/* Departments */}
      <section className="py-16 px-4">
        <div className="max-w-6xl mx-auto">
          <div className="text-center mb-12">
            <h2 className="text-4xl font-bold text-white mb-4">Contact by Department</h2>
            <p className="text-xl text-gray-300">Reach out to the right team for faster, more targeted assistance.</p>
          </div>
          
          <div className="grid md:grid-cols-2 gap-8">
            {departments.map((dept, index) => (
              <div key={index} className="bg-white/10 backdrop-blur-sm rounded-2xl p-6 border border-white/10 hover:bg-white/15 transition-all duration-300">
                <div className="flex items-start">
                  <div className="text-blue-400 mr-4 mt-1">
                    {dept.icon}
                  </div>
                  <div className="flex-1">
                    <h3 className="text-xl font-bold text-white mb-2">{dept.title}</h3>
                    <p className="text-gray-300 mb-3">{dept.description}</p>
                    <a href={`mailto:${dept.email}`} className="text-blue-400 hover:text-blue-300 font-semibold">
                      {dept.email}
                    </a>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Office Locations */}
      <section className="py-16 px-4 bg-white/5 backdrop-blur-sm">
        <div className="max-w-6xl mx-auto">
          <div className="text-center mb-12">
            <h2 className="text-4xl font-bold text-white mb-4">Our Offices</h2>
            <p className="text-xl text-gray-300">Visit us at one of our global locations or reach out to your local team.</p>
          </div>
          
          <div className="grid md:grid-cols-3 gap-8">
            {officeLocations.map((office, index) => (
              <div key={index} className="bg-white/10 backdrop-blur-sm rounded-2xl p-6 border border-white/10 hover:bg-white/15 transition-all duration-300">
                <div className="flex items-start mb-4">
                  <MapPin className="w-6 h-6 text-blue-400 mr-3 mt-1" />
                  <div>
                    <h3 className="text-xl font-bold text-white mb-1">
                      {office.city}
                      {office.isHeadquarters && (
                        <span className="ml-2 px-2 py-1 bg-blue-600 text-white text-xs rounded-full">HQ</span>
                      )}
                    </h3>
                    <p className="text-gray-300 text-sm">{office.address}</p>
                    <p className="text-gray-300 text-sm mb-3">{office.postal}</p>
                    <div className="flex items-center">
                      <Phone className="w-4 h-4 text-blue-400 mr-2" />
                      <span className="text-blue-400 text-sm">{office.phone}</span>
                    </div>
                  </div>
                </div>
                <div className="flex items-center text-gray-400 text-sm">
                  <Clock className="w-4 h-4 mr-2" />
                  Monday - Friday, 9:00 AM - 6:00 PM
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* FAQ Section */}
      <section className="py-16 px-4">
        <div className="max-w-4xl mx-auto">
          <div className="text-center mb-12">
            <h2 className="text-4xl font-bold text-white mb-4">Frequently Asked Questions</h2>
            <p className="text-xl text-gray-300">Quick answers to common questions. Can't find what you're looking for? Contact us!</p>
          </div>
          
          <div className="space-y-6">
            {faqItems.map((faq, index) => (
              <div key={index} className="bg-white/10 backdrop-blur-sm rounded-2xl p-6 border border-white/10">
                <h3 className="text-lg font-semibold text-white mb-3">{faq.question}</h3>
                <p className="text-gray-300 leading-relaxed">{faq.answer}</p>
              </div>
            ))}
          </div>
          
          <div className="text-center mt-8">
            <button className="px-8 py-4 border-2 border-white/30 text-white rounded-full font-semibold hover:bg-white/10 transition-all duration-300">
              View All FAQs
            </button>
          </div>
        </div>
      </section>

      {/* Emergency Support */}
      <section className="py-16 px-4">
        <div className="max-w-4xl mx-auto text-center">
          <div className="bg-gradient-to-r from-red-600/20 to-orange-600/20 backdrop-blur-sm rounded-3xl p-12 border border-red-400/20">
            <h2 className="text-3xl font-bold text-white mb-4">Need Urgent Help?</h2>
            <p className="text-xl text-gray-300 mb-6">
              For critical technical issues affecting your learning or urgent account problems, 
              contact our emergency support line.
            </p>
            <div className="flex flex-col sm:flex-row gap-4 justify-center items-center">
              <button className="px-8 py-4 bg-gradient-to-r from-red-600 to-orange-600 text-white rounded-full font-semibold hover:from-red-700 hover:to-orange-700 transform hover:scale-105 transition-all duration-300 shadow-lg hover:shadow-xl">
                Emergency Support: +1 (555) 911-HELP
              </button>
              <div className="text-gray-300 text-sm">
                Available 24/7 for critical issues
              </div>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
