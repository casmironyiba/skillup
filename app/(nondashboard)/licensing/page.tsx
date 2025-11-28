'use client'

import { useState } from 'react';
import { Award, BookOpen, Users, Building2, Globe, Check, X, Crown, Star, ChevronRight } from 'lucide-react';

export default function LicensingPage() {
  const [selectedPlan, setSelectedPlan] = useState('individual');

  const licenseTypes = [
    {
      id: 'individual',
      name: 'Individual License',
      icon: <Users className="w-8 h-8" />,
      price: '$29',
      period: '/month',
      description: 'Perfect for individual learners and professionals',
      features: [
        'Access to all courses and learning materials',
        'Personal progress tracking and certificates',
        'Community forum access',
        'Mobile app access',
        'Offline content download',
        'Email support',
        '30-day money-back guarantee'
      ],
      restrictions: [
        'For personal use only',
        'Cannot share account credentials',
        'No commercial redistribution'
      ],
      popular: false
    },
    {
      id: 'team',
      name: 'Team License',
      icon: <Building2 className="w-8 h-8" />,
      price: '$99',
      period: '/month (up to 10 users)',
      description: 'Ideal for small teams and startups',
      features: [
        'Everything in Individual License',
        'Team dashboard and analytics',
        'Bulk user management',
        'Custom learning paths',
        'Priority email support',
        'Team collaboration tools',
        'Progress reporting',
        'SSO integration'
      ],
      restrictions: [
        'Limited to specified team members',
        'Usage monitoring applies',
        'No reselling rights'
      ],
      popular: true
    },
    {
      id: 'enterprise',
      name: 'Enterprise License',
      icon: <Crown className="w-8 h-8" />,
      price: 'Custom',
      period: 'pricing',
      description: 'Comprehensive solution for large organizations',
      features: [
        'Everything in Team License',
        'Unlimited users',
        'Custom branding and white-labeling',
        'Advanced analytics and reporting',
        'Dedicated account manager',
        'Custom integrations',
        'On-premises deployment option',
        'Service level agreements (SLA)',
        '24/7 phone support'
      ],
      restrictions: [
        'Contract-based terms',
        'Compliance requirements',
        'Usage audits may apply'
      ],
      popular: false
    }
  ];

  const usageGuidelines = [
    {
      title: 'Permitted Uses',
      icon: <Check className="w-6 h-6 text-green-400" />,
      items: [
        'Personal skill development and career advancement',
        'Educational purposes in accredited institutions',
        'Internal training within licensed organization',
        'Portfolio development and showcasing completed projects',
        'Reference materials for work-related tasks'
      ]
    },
    {
      title: 'Prohibited Uses',
      icon: <X className="w-6 h-6 text-red-400" />,
      items: [
        'Redistribution or resale of course content',
        'Sharing login credentials with unauthorized users',
        'Commercial use beyond license scope',
        'Reverse engineering or copying platform features',
        'Creating derivative training programs for sale'
      ]
    }
  ];

  const intellectualProperty = [
    {
      title: 'Course Content',
      description: 'All course materials, including videos, text, code samples, and assessments, are protected by copyright and remain the intellectual property of TechLinage and our instructors.'
    },
    {
      title: 'Student Work',
      description: 'You retain ownership of original work you create while taking courses, but grant TechLinage a license to use anonymized examples for educational purposes.'
    },
    {
      title: 'Certificates',
      description: 'Digital certificates issued by TechLinage are authentic credentials that verify course completion and cannot be altered or reproduced.'
    },
    {
      title: 'Platform Technology',
      description: 'The TechLinage learning platform, including its design, functionality, and underlying technology, is proprietary and protected by intellectual property laws.'
    }
  ];

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-900 via-purple-900 to-slate-900">
      {/* Hero Section */}
      <section className="relative py-24 px-4 overflow-hidden">
        <div className="absolute inset-0 bg-gradient-to-r from-blue-600/20 to-purple-600/20 backdrop-blur-3xl"></div>
        <div className="relative max-w-4xl mx-auto text-center">
          <div className="inline-flex items-center px-4 py-2 bg-white/10 rounded-full text-sm font-medium text-white mb-6 backdrop-blur-sm">
            <Award className="w-4 h-4 mr-2 text-yellow-400" />
            Clear and fair licensing terms
          </div>
          <h1 className="text-5xl md:text-6xl font-bold text-white mb-6 leading-tight">
            Licensing & <span className="bg-gradient-to-r from-blue-400 to-purple-400 bg-clip-text text-transparent">Terms</span>
          </h1>
          <p className="text-xl text-gray-300 mb-8 leading-relaxed">
            Choose the right license for your learning needs. All plans include access to our comprehensive course library and learning platform.
          </p>
        </div>
      </section>

      {/* License Plans */}
      <section className="py-16 px-4">
        <div className="max-w-7xl mx-auto">
          <div className="text-center mb-12">
            <h2 className="text-4xl font-bold text-white mb-4">Choose Your License</h2>
            <p className="text-xl text-gray-300">Select the plan that best fits your learning goals and organization size.</p>
          </div>
          
          <div className="grid lg:grid-cols-3 gap-8">
            {licenseTypes.map((license) => (
              <div 
                key={license.id}
                className={`relative bg-white/10 backdrop-blur-sm rounded-3xl p-8 border transition-all duration-300 hover:transform hover:-translate-y-2 ${
                  license.popular 
                    ? 'border-blue-400 shadow-2xl shadow-blue-400/20' 
                    : 'border-white/10 hover:border-white/20'
                }`}
              >
                {license.popular && (
                  <div className="absolute -top-4 left-1/2 transform -translate-x-1/2">
                    <div className="bg-gradient-to-r from-blue-600 to-purple-600 text-white px-6 py-2 rounded-full text-sm font-semibold flex items-center">
                      <Star className="w-4 h-4 mr-2" />
                      Most Popular
                    </div>
                  </div>
                )}
                
                <div className="text-center mb-8">
                  <div className="text-blue-400 mb-4">
                    {license.icon}
                  </div>
                  <h3 className="text-2xl font-bold text-white mb-2">{license.name}</h3>
                  <p className="text-gray-300 mb-4">{license.description}</p>
                  <div className="text-4xl font-bold text-white mb-2">
                    {license.price}
                    <span className="text-lg text-gray-400 font-normal">{license.period}</span>
                  </div>
                </div>

                <div className="space-y-4 mb-8">
                  <h4 className="text-lg font-semibold text-white">Features:</h4>
                  {license.features.map((feature, index) => (
                    <div key={index} className="flex items-start">
                      <Check className="w-5 h-5 text-green-400 mr-3 mt-0.5 flex-shrink-0" />
                      <span className="text-gray-300 text-sm">{feature}</span>
                    </div>
                  ))}
                </div>

                <div className="space-y-4 mb-8">
                  <h4 className="text-lg font-semibold text-white">Usage Terms:</h4>
                  {license.restrictions.map((restriction, index) => (
                    <div key={index} className="flex items-start">
                      <div className="w-2 h-2 bg-yellow-400 rounded-full mr-3 mt-2 flex-shrink-0"></div>
                      <span className="text-gray-300 text-sm">{restriction}</span>
                    </div>
                  ))}
                </div>

                <button 
                  className={`w-full px-6 py-4 rounded-full font-semibold transition-all duration-300 flex items-center justify-center ${
                    license.popular
                      ? 'bg-gradient-to-r from-blue-600 to-purple-600 text-white hover:from-blue-700 hover:to-purple-700 transform hover:scale-105 shadow-lg hover:shadow-xl'
                      : 'border-2 border-white/30 text-white hover:bg-white/10'
                  }`}
                >
                  {license.price === 'Custom' ? 'Contact Sales' : 'Get Started'}
                  <ChevronRight className="w-5 h-5 ml-2" />
                </button>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Usage Guidelines */}
      <section className="py-16 px-4 bg-white/5 backdrop-blur-sm">
        <div className="max-w-6xl mx-auto">
          <div className="text-center mb-12">
            <h2 className="text-4xl font-bold text-white mb-4">Usage Guidelines</h2>
            <p className="text-xl text-gray-300">Understanding what you can and cannot do with your TechLinage license.</p>
          </div>
          
          <div className="grid md:grid-cols-2 gap-8">
            {usageGuidelines.map((guideline, index) => (
              <div key={index} className="bg-white/10 backdrop-blur-sm rounded-2xl p-8 border border-white/10">
                <div className="flex items-center mb-6">
                  {guideline.icon}
                  <h3 className="text-2xl font-bold text-white ml-3">{guideline.title}</h3>
                </div>
                <div className="space-y-3">
                  {guideline.items.map((item, itemIndex) => (
                    <div key={itemIndex} className="flex items-start">
                      <div className="w-2 h-2 bg-blue-400 rounded-full mr-3 mt-2 flex-shrink-0"></div>
                      <span className="text-gray-300">{item}</span>
                    </div>
                  ))}
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Intellectual Property */}
      <section className="py-16 px-4">
        <div className="max-w-6xl mx-auto">
          <div className="text-center mb-12">
            <h2 className="text-4xl font-bold text-white mb-4">Intellectual Property Rights</h2>
            <p className="text-xl text-gray-300">Understanding ownership and usage rights for course content and materials.</p>
          </div>
          
          <div className="grid md:grid-cols-2 gap-8">
            {intellectualProperty.map((item, index) => (
              <div key={index} className="bg-white/10 backdrop-blur-sm rounded-2xl p-8 border border-white/10 hover:bg-white/15 transition-all duration-300">
                <h3 className="text-xl font-bold text-white mb-4">{item.title}</h3>
                <p className="text-gray-300 leading-relaxed">{item.description}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* License Agreement Summary */}
      <section className="py-16 px-4 bg-white/5 backdrop-blur-sm">
        <div className="max-w-4xl mx-auto">
          <div className="bg-white/10 backdrop-blur-sm rounded-3xl p-8 border border-white/10">
            <h2 className="text-3xl font-bold text-white mb-6 text-center">License Agreement Summary</h2>
            <div className="prose prose-invert max-w-none">
              <div className="grid md:grid-cols-2 gap-8 text-gray-300">
                <div>
                  <h4 className="text-lg font-semibold text-white mb-3">Duration & Renewal</h4>
                  <p className="mb-4">Licenses are valid for the subscription period and automatically renew unless cancelled. You can cancel anytime with 30 days notice.</p>
                  
                  <h4 className="text-lg font-semibold text-white mb-3">Support & Updates</h4>
                  <p>All licenses include access to platform updates, new course releases, and customer support based on your plan level.</p>
                </div>
                <div>
                  <h4 className="text-lg font-semibold text-white mb-3">Compliance</h4>
                  <p className="mb-4">License holders must comply with all terms and conditions. Violations may result in account suspension or termination.</p>
                  
                  <h4 className="text-lg font-semibold text-white mb-3">Modifications</h4>
                  <p>TechLinage reserves the right to modify license terms with 30 days advance notice to active subscribers.</p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Contact CTA */}
      <section className="py-16 px-4">
        <div className="max-w-4xl mx-auto text-center">
          <div className="bg-gradient-to-r from-blue-600/20 to-purple-600/20 backdrop-blur-sm rounded-3xl p-12 border border-white/10">
            <Globe className="w-16 h-16 text-blue-400 mx-auto mb-6" />
            <h2 className="text-4xl font-bold text-white mb-6">Need a Custom License?</h2>
            <p className="text-xl text-gray-300 mb-8 leading-relaxed">
              Have specific requirements or need a tailored licensing solution? Our team is here to help create the perfect plan for your organization.
            </p>
            <div className="flex flex-col sm:flex-row gap-4 justify-center">
              <button className="px-8 py-4 bg-gradient-to-r from-blue-600 to-purple-600 text-white rounded-full font-semibold hover:from-blue-700 hover:to-purple-700 transform hover:scale-105 transition-all duration-300 shadow-lg hover:shadow-xl">
                Contact Sales Team
              </button>
              <button className="px-8 py-4 border-2 border-white/30 text-white rounded-full font-semibold hover:bg-white/10 transition-all duration-300">
                Download License FAQ
              </button>
            </div>
          </div>
        </div>
      </section>

      {/* Legal Footer */}
      <section className="py-8 px-4">
        <div className="max-w-4xl mx-auto text-center">
          <p className="text-sm text-gray-400">
            For complete terms and conditions, please review our full <span className="text-blue-400 hover:underline cursor-pointer">License Agreement</span>. 
            This page provides a summary of key licensing terms. Last updated: January 30, 2025.
          </p>
        </div>
      </section>
    </div>
  );
}
