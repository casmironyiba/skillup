'use client'

import { useState } from 'react';
import { Shield, Eye, Lock, Database, Users, Globe, ChevronDown, ChevronRight } from 'lucide-react';

export default function PrivacyPolicyPage() {
  const [expandedSection, setExpandedSection] = useState(null);

  const toggleSection = (section) => {
    setExpandedSection(expandedSection === section ? null : section);
  };

  const privacySections = [
    {
      id: 'information-collection',
      title: 'Information We Collect',
      icon: <Database className="w-6 h-6" />,
      content: `We collect information you provide directly to us, such as when you create an account, enroll in courses, or contact us. This includes:

• Personal information (name, email address, phone number)
• Educational background and preferences
• Payment information (processed securely through third-party providers)
• Course progress and performance data
• Communications with our support team

We also automatically collect certain information when you use our platform, including device information, IP address, browser type, and usage patterns to improve our services.`
    },
    {
      id: 'information-use',
      title: 'How We Use Your Information',
      icon: <Eye className="w-6 h-6" />,
      content: `We use the information we collect to:

• Provide, maintain, and improve our educational services
• Process transactions and send related information
• Send you technical notices, updates, and educational content
• Respond to your comments, questions, and customer service requests
• Communicate with you about courses, features, and promotional offers
• Monitor and analyze trends, usage, and activities
• Personalize your learning experience and course recommendations
• Detect, investigate, and prevent fraudulent transactions and other illegal activities`
    },
    {
      id: 'information-sharing',
      title: 'Information Sharing and Disclosure',
      icon: <Users className="w-6 h-6" />,
      content: `We do not sell, trade, or otherwise transfer your personal information to third parties except in the following circumstances:

• With your consent or at your direction
• With service providers who assist us in operating our platform
• To comply with laws, regulations, or legal requests
• To protect the rights, property, or safety of TechLinage, our users, or others
• In connection with a merger, acquisition, or sale of assets
• With instructors for course-related communications (limited to necessary information)

All third-party service providers are bound by confidentiality agreements and are prohibited from using your information for any other purpose.`
    },
    {
      id: 'data-security',
      title: 'Data Security',
      icon: <Lock className="w-6 h-6" />,
      content: `We implement appropriate technical and organizational security measures to protect your personal information against unauthorized access, alteration, disclosure, or destruction. These measures include:

• Encryption of data in transit and at rest
• Regular security assessments and updates
• Access controls and authentication systems
• Employee training on data protection
• Secure data centers with physical access controls
• Regular backups and disaster recovery procedures

However, no method of transmission over the internet or electronic storage is 100% secure, and we cannot guarantee absolute security.`
    },
    {
      id: 'data-retention',
      title: 'Data Retention',
      icon: <Database className="w-6 h-6" />,
      content: `We retain your personal information for as long as necessary to fulfill the purposes outlined in this policy, unless a longer retention period is required or permitted by law. Specifically:

• Account information: Retained while your account is active and for a reasonable period thereafter
• Course data: Retained to provide ongoing access to your completed courses and certificates
• Communication records: Retained for customer service and legal purposes
• Usage data: Aggregated and anonymized data may be retained indefinitely for analytical purposes

You may request deletion of your personal information at any time, subject to legal and contractual obligations.`
    },
    {
      id: 'your-rights',
      title: 'Your Rights and Choices',
      icon: <Shield className="w-6 h-6" />,
      content: `You have several rights regarding your personal information:

• Access: Request a copy of the personal information we hold about you
• Correction: Request correction of inaccurate or incomplete information
• Deletion: Request deletion of your personal information (subject to certain exceptions)
• Portability: Request a copy of your information in a structured, machine-readable format
• Objection: Object to certain types of processing of your information
• Restriction: Request restriction of processing in certain circumstances

To exercise these rights, please contact us at privacy@techlinage.com. We will respond to your request within 30 days.`
    },
    {
      id: 'cookies',
      title: 'Cookies and Tracking Technologies',
      icon: <Globe className="w-6 h-6" />,
      content: `We use cookies and similar tracking technologies to enhance your experience on our platform:

• Essential cookies: Necessary for the platform to function properly
• Analytics cookies: Help us understand how you use our platform
• Preference cookies: Remember your settings and preferences
• Marketing cookies: Used to deliver relevant advertisements

You can control cookie settings through your browser preferences. However, disabling certain cookies may affect the functionality of our platform. We also use third-party analytics services like Google Analytics to understand user behavior and improve our services.`
    }
  ];

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-900 via-purple-900 to-slate-900">
      {/* Hero Section */}
      <section className="relative py-24 px-4 overflow-hidden">
        <div className="absolute inset-0 bg-gradient-to-r from-blue-600/20 to-purple-600/20 backdrop-blur-3xl"></div>
        <div className="relative max-w-4xl mx-auto text-center">
          <div className="inline-flex items-center px-4 py-2 bg-white/10 rounded-full text-sm font-medium text-white mb-6 backdrop-blur-sm">
            <Shield className="w-4 h-4 mr-2 text-green-400" />
            Your privacy is our priority
          </div>
          <h1 className="text-5xl md:text-6xl font-bold text-white mb-6 leading-tight">
            Privacy <span className="bg-gradient-to-r from-blue-400 to-purple-400 bg-clip-text text-transparent">Policy</span>
          </h1>
          <p className="text-xl text-gray-300 mb-8 leading-relaxed">
            We're committed to protecting your personal information and being transparent about how we collect, use, and share your data.
          </p>
          <div className="text-sm text-gray-400">
            Last updated: January 30, 2025
          </div>
        </div>
      </section>

      {/* Quick Overview */}
      <section className="py-16 px-4">
        <div className="max-w-6xl mx-auto">
          <div className="bg-white/10 backdrop-blur-sm rounded-3xl p-8 mb-12 border border-white/10">
            <h2 className="text-3xl font-bold text-white mb-6 text-center">Privacy at a Glance</h2>
            <div className="grid md:grid-cols-3 gap-8">
              <div className="text-center">
                <Lock className="w-12 h-12 text-blue-400 mx-auto mb-4" />
                <h3 className="text-xl font-semibold text-white mb-2">Secure by Design</h3>
                <p className="text-gray-300">Your data is encrypted and protected with industry-standard security measures.</p>
              </div>
              <div className="text-center">
                <Eye className="w-12 h-12 text-purple-400 mx-auto mb-4" />
                <h3 className="text-xl font-semibold text-white mb-2">Transparent Usage</h3>
                <p className="text-gray-300">We clearly explain how we collect, use, and protect your personal information.</p>
              </div>
              <div className="text-center">
                <Shield className="w-12 h-12 text-green-400 mx-auto mb-4" />
                <h3 className="text-xl font-semibold text-white mb-2">Your Control</h3>
                <p className="text-gray-300">You have full control over your data with easy access, correction, and deletion options.</p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Detailed Sections */}
      <section className="py-16 px-4">
        <div className="max-w-4xl mx-auto">
          <div className="space-y-6">
            {privacySections.map((section, index) => (
              <div key={section.id} className="bg-white/10 backdrop-blur-sm rounded-2xl border border-white/10 overflow-hidden">
                <button
                  onClick={() => toggleSection(section.id)}
                  className="w-full p-6 text-left flex items-center justify-between hover:bg-white/5 transition-all duration-300"
                >
                  <div className="flex items-center">
                    <div className="text-blue-400 mr-4">
                      {section.icon}
                    </div>
                    <h3 className="text-xl font-semibold text-white">{section.title}</h3>
                  </div>
                  <div className="text-gray-400">
                    {expandedSection === section.id ? <ChevronDown className="w-5 h-5" /> : <ChevronRight className="w-5 h-5" />}
                  </div>
                </button>
                {expandedSection === section.id && (
                  <div className="px-6 pb-6">
                    <div className="bg-white/5 rounded-xl p-6 ml-10">
                      <div className="text-gray-300 leading-relaxed whitespace-pre-line">
                        {section.content}
                      </div>
                    </div>
                  </div>
                )}
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Contact Section */}
      <section className="py-16 px-4">
        <div className="max-w-4xl mx-auto">
          <div className="bg-gradient-to-r from-blue-600/20 to-purple-600/20 backdrop-blur-sm rounded-3xl p-8 text-center border border-white/10">
            <h2 className="text-3xl font-bold text-white mb-4">Questions About Your Privacy?</h2>
            <p className="text-xl text-gray-300 mb-6">
              If you have any questions about this Privacy Policy or our data practices, we're here to help.
            </p>
            <div className="flex flex-col sm:flex-row gap-4 justify-center items-center">
              <button className="px-8 py-4 bg-gradient-to-r from-blue-600 to-purple-600 text-white rounded-full font-semibold hover:from-blue-700 hover:to-purple-700 transform hover:scale-105 transition-all duration-300 shadow-lg hover:shadow-xl">
                Contact Privacy Team
              </button>
              <div className="text-gray-300">
                Email: <span className="text-blue-400">privacy@techlinage.com</span>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Legal Notice */}
      <section className="py-8 px-4">
        <div className="max-w-4xl mx-auto text-center">
          <p className="text-sm text-gray-400">
            This Privacy Policy is effective as of the date last updated above and will remain in effect except with respect to any changes in its provisions in the future, which will be in effect immediately after being posted on this page.
          </p>
        </div>
      </section>
    </div>
  );
}
