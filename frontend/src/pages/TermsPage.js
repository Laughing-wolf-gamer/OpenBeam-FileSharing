import React, { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { 
  FileText, 
  Scale, 
  Shield, 
  AlertTriangle, 
  Users, 
  CreditCard, 
  Gavel, 
  Mail,
  Calendar,
  ExternalLink,
  ChevronRight,
  Download
} from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '../components/ui/Card';
import { Button } from '../components/ui/Button';


export const TermsPage = () => {
  const [termsOfService, setTermsOfService] = useState(null);
  const [activeSection, setActiveSection] = useState('');
  const [loading, setLoading] = useState(true);

  // Mock API call to fetch terms of service
  useEffect(() => {
    const fetchTermsOfService = async () => {
      setLoading(true);
      
      // Simulate API delay
      await new Promise(resolve => setTimeout(resolve, 1000));

      const mockTermsOfService = {
        version: '3.2',
        effectiveDate: '2024-01-01T00:00:00Z',
        lastUpdated: '2024-02-15T10:00:00Z',
        sections: [
          {
            id: 'acceptance',
            title: 'Acceptance of Terms',
            content: 'By accessing and using BeamDrop, you accept and agree to be bound by the terms and provision of this agreement. These Terms of Service constitute a legally binding agreement between you and BeamDrop.',
            icon: 'Scale',
            lastUpdated: '2024-02-15T10:00:00Z'
          },
          {
            id: 'service-description',
            title: 'Service Description',
            content: 'BeamDrop is a file sharing platform that allows users to upload, store, and share files securely. Our service includes various features and tools designed to facilitate secure file transfer and collaboration.',
            icon: 'FileText',
            lastUpdated: '2024-02-10T14:30:00Z',
            subsections: [
              {
                id: 'core-features',
                title: 'Core Features',
                content: 'Our service includes file upload and download, secure link generation, password protection, file expiration settings, and basic analytics on file sharing activity.'
              },
              {
                id: 'premium-features',
                title: 'Premium Features',
                content: 'Premium accounts include increased storage limits, longer retention periods, advanced security features, team collaboration tools, and priority customer support.'
              },
              {
                id: 'service-availability',
                title: 'Service Availability',
                content: 'We strive to maintain high service availability but do not guarantee uninterrupted access. Scheduled maintenance and unexpected downtime may occur.'
              }
            ]
          },
          {
            id: 'user-accounts',
            title: 'User Accounts and Registration',
            content: 'To access certain features of our service, you may be required to create an account. You are responsible for maintaining the confidentiality of your account credentials.',
            icon: 'Users',
            lastUpdated: '2024-02-08T09:15:00Z',
            subsections: [
              {
                id: 'account-creation',
                title: 'Account Creation',
                content: 'You must provide accurate and complete information when creating an account. You are responsible for keeping your account information up to date.'
              },
              {
                id: 'account-security',
                title: 'Account Security',
                content: 'You are responsible for maintaining the security of your account and password. You must notify us immediately of any unauthorized use of your account.'
              },
              {
                id: 'account-termination',
                title: 'Account Termination',
                content: 'You may terminate your account at any time. We reserve the right to suspend or terminate accounts that violate these terms or for any other reason at our discretion.'
              }
            ]
          },
          {
            id: 'acceptable-use',
            title: 'Acceptable Use Policy',
            content: 'You agree to use our service only for lawful purposes and in accordance with these Terms of Service. Certain activities are strictly prohibited.',
            icon: 'Shield',
            lastUpdated: '2024-02-05T16:20:00Z',
            subsections: [
              {
                id: 'prohibited-content',
                title: 'Prohibited Content',
                content: 'You may not upload, share, or distribute content that is illegal, harmful, threatening, abusive, defamatory, obscene, or otherwise objectionable. This includes malware, viruses, and copyrighted material without permission.'
              },
              {
                id: 'prohibited-activities',
                title: 'Prohibited Activities',
                content: 'You may not attempt to gain unauthorized access to our systems, interfere with the service, or use automated tools to access the service without permission.'
              },
              {
                id: 'compliance',
                title: 'Legal Compliance',
                content: 'You must comply with all applicable laws and regulations when using our service. You are solely responsible for ensuring your use complies with local laws.'
              },
              {
                id: 'reporting',
                title: 'Reporting Violations',
                content: 'If you become aware of any violations of these terms, please report them to us immediately. We investigate all reports and take appropriate action.'
              }
            ]
          },
          {
            id: 'content-ownership',
            title: 'Content Ownership and Rights',
            content: 'You retain ownership of all content you upload to our service. By uploading content, you grant us certain limited rights to provide our service.',
            icon: 'FileText',
            lastUpdated: '2024-02-03T11:45:00Z',
            subsections: [
              {
                id: 'user-content',
                title: 'Your Content',
                content: 'You retain all rights to content you upload. You represent that you have the right to upload and share the content and that it does not violate any third-party rights.'
              },
              {
                id: 'license-grant',
                title: 'License to BeamDrop',
                content: 'You grant us a limited, non-exclusive license to store, process, and transmit your content solely for the purpose of providing our service.'
              },
              {
                id: 'content-removal',
                title: 'Content Removal',
                content: 'We reserve the right to remove content that violates these terms or for any other reason. We will provide notice when possible, but immediate removal may be necessary in some cases.'
              }
            ]
          },
          {
            id: 'privacy-security',
            title: 'Privacy and Security',
            content: 'We are committed to protecting your privacy and securing your data. Our privacy practices are detailed in our Privacy Policy.',
            icon: 'Shield',
            lastUpdated: '2024-02-01T13:30:00Z',
            subsections: [
              {
                id: 'data-protection',
                title: 'Data Protection',
                content: 'We implement industry-standard security measures to protect your data, including encryption, access controls, and regular security audits.'
              },
              {
                id: 'privacy-policy',
                title: 'Privacy Policy',
                content: 'Our Privacy Policy, which is incorporated into these terms by reference, describes how we collect, use, and protect your information.'
              },
              {
                id: 'data-breach',
                title: 'Data Breach Notification',
                content: 'In the event of a data breach that may affect your personal information, we will notify you and relevant authorities as required by law.'
              }
            ]
          },
          {
            id: 'payment-billing',
            title: 'Payment and Billing',
            content: 'Certain features of our service require payment. By purchasing a premium plan, you agree to pay all applicable fees and charges.',
            icon: 'CreditCard',
            lastUpdated: '2024-01-28T08:00:00Z',
            subsections: [
              {
                id: 'subscription-fees',
                title: 'Subscription Fees',
                content: 'Premium plans are billed on a recurring basis. Fees are charged in advance and are non-refundable except as required by law or as specified in our refund policy.'
              },
              {
                id: 'payment-methods',
                title: 'Payment Methods',
                content: 'We accept major credit cards and other payment methods as displayed during checkout. You authorize us to charge your chosen payment method for all fees.'
              },
              {
                id: 'billing-changes',
                title: 'Billing Changes',
                content: 'We may change our pricing at any time. We will provide advance notice of price changes for existing subscribers, and changes will take effect at your next billing cycle.'
              },
              {
                id: 'refunds',
                title: 'Refunds and Cancellations',
                content: 'You may cancel your subscription at any time. We offer a 30-day money-back guarantee for new subscribers. Refunds are processed according to our refund policy.'
              }
            ]
          },
          {
            id: 'disclaimers',
            title: 'Disclaimers and Limitations',
            content: 'Our service is provided "as is" without warranties of any kind. We disclaim all warranties, express or implied, including warranties of merchantability and fitness for a particular purpose.',
            icon: 'AlertTriangle',
            lastUpdated: '2024-01-25T15:45:00Z',
            subsections: [
              {
                id: 'service-availability',
                title: 'Service Availability',
                content: 'We do not guarantee that our service will be available at all times or that it will be error-free. Service interruptions may occur due to maintenance, technical issues, or other factors.'
              },
              {
                id: 'data-loss',
                title: 'Data Loss',
                content: 'While we implement backup and recovery procedures, we are not responsible for data loss. You are responsible for maintaining your own backups of important data.'
              },
              {
                id: 'third-party-services',
                title: 'Third-Party Services',
                content: 'Our service may integrate with third-party services. We are not responsible for the availability, content, or practices of third-party services.'
              }
            ]
          },
          {
            id: 'liability',
            title: 'Limitation of Liability',
            content: 'To the maximum extent permitted by law, BeamDrop shall not be liable for any indirect, incidental, special, consequential, or punitive damages.',
            icon: 'Scale',
            lastUpdated: '2024-01-20T12:00:00Z',
            subsections: [
              {
                id: 'damage-limitation',
                title: 'Damage Limitation',
                content: 'Our total liability for any claims arising from or related to our service shall not exceed the amount you paid us in the twelve months preceding the claim.'
              },
              {
                id: 'indemnification',
                title: 'Indemnification',
                content: 'You agree to indemnify and hold us harmless from any claims, damages, or expenses arising from your use of our service or violation of these terms.'
              }
            ]
          },
          {
            id: 'termination',
            title: 'Termination',
            content: 'Either party may terminate this agreement at any time. Upon termination, your right to use the service will cease immediately.',
            icon: 'AlertTriangle',
            lastUpdated: '2024-01-15T10:30:00Z',
            subsections: [
              {
                id: 'termination-by-user',
                title: 'Termination by User',
                content: 'You may terminate your account and this agreement at any time by deleting your account or discontinuing use of our service.'
              },
              {
                id: 'termination-by-beamdrop',
                title: 'Termination by BeamDrop',
                content: 'We may terminate your account or access to our service at any time, with or without cause, with or without notice.'
              },
              {
                id: 'effect-of-termination',
                title: 'Effect of Termination',
                content: 'Upon termination, your files may be deleted and your access to the service will be revoked. Certain provisions of these terms will survive termination.'
              }
            ]
          },
          {
            id: 'governing-law',
            title: 'Governing Law and Disputes',
            content: 'These terms are governed by the laws of [Jurisdiction]. Any disputes will be resolved through binding arbitration or in the courts of [Jurisdiction].',
            icon: 'Gavel',
            lastUpdated: '2024-01-12T14:20:00Z',
            subsections: [
              {
                id: 'applicable-law',
                title: 'Applicable Law',
                content: 'These terms and your use of our service are governed by the laws of the jurisdiction where BeamDrop is incorporated, without regard to conflict of law principles.'
              },
              {
                id: 'dispute-resolution',
                title: 'Dispute Resolution',
                content: 'We encourage resolving disputes through direct communication. If that fails, disputes may be resolved through mediation or arbitration as specified in these terms.'
              },
              {
                id: 'class-action-waiver',
                title: 'Class Action Waiver',
                content: 'You agree to resolve disputes individually and waive any right to participate in class action lawsuits or class-wide arbitration.'
              }
            ]
          },
          {
            id: 'changes-to-terms',
            title: 'Changes to Terms',
            content: 'We may modify these terms at any time. We will notify users of material changes and continued use of the service constitutes acceptance of the modified terms.',
            icon: 'Calendar',
            lastUpdated: '2024-01-10T09:00:00Z'
          },
          {
            id: 'contact-information',
            title: 'Contact Information',
            content: 'If you have any questions about these Terms of Service, please contact us at legal@beamdrop.com or through our support channels.',
            icon: 'Mail',
            lastUpdated: '2024-01-08T16:30:00Z'
          }
        ]
      };

      setTermsOfService(mockTermsOfService);
      setActiveSection(mockTermsOfService.sections[0].id);
      setLoading(false);
    };

    fetchTermsOfService();
  }, []);

  const getIcon = (iconName) => {
    const icons = {
      FileText,
      Scale,
      Shield,
      AlertTriangle,
      Users,
      CreditCard,
      Gavel,
      Mail,
      Calendar,
      ExternalLink
    };
    return icons[iconName] || FileText;
  };

  const scrollToSection = (sectionId) => {
    setActiveSection(sectionId);
    const element = document.getElementById(sectionId);
    if (element) {
      element.scrollIntoView({ behavior: 'smooth' });
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-primary-600"></div>
      </div>
    );
  }

  if (!termsOfService) {
    return (
      <div className="py-12 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 text-center">
        <h1 className="text-3xl font-bold text-gray-900 dark:text-white">Terms of Service Not Available</h1>
        <p className="mt-4 text-xl text-gray-600 dark:text-gray-300">
          We're unable to load the terms of service at this time. Please try again later.
        </p>
      </div>
    );
  }

  return (
    <div className="py-12 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
      {/* Header */}
      <div className="text-center mb-12">
        <motion.h1
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="text-4xl font-bold text-gray-900 dark:text-white sm:text-5xl"
        >
          Terms of Service
        </motion.h1>
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.1 }}
          className="mt-4 space-y-2"
        >
          <p className="text-xl text-gray-600 dark:text-gray-300">
            Legal terms and conditions for using BeamDrop
          </p>
          <div className="flex items-center justify-center space-x-4 text-sm text-gray-500 dark:text-gray-400">
            <span>Version {termsOfService.version}</span>
            <span>•</span>
            <span>Effective: {new Date(termsOfService.effectiveDate).toLocaleDateString()}</span>
            <span>•</span>
            <span>Last Updated: {new Date(termsOfService.lastUpdated).toLocaleDateString()}</span>
          </div>
        </motion.div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-4 gap-8">
        {/* Table of Contents */}
        <div className="lg:col-span-1">
          <div className="sticky top-8">
            <Card>
              <CardHeader>
                <CardTitle className="text-lg">Table of Contents</CardTitle>
              </CardHeader>
              <CardContent>
                <nav className="space-y-2">
                  {termsOfService.sections.map((section, index) => {
                    const Icon = getIcon(section.icon);
                    return (
                      <button
                        key={section.id}
                        onClick={() => scrollToSection(section.id)}
                        className={`w-full flex items-center p-2 rounded-lg text-left transition-colors ${
                          activeSection === section.id
                            ? 'bg-primary-100 dark:bg-primary-900/20 text-primary-700 dark:text-primary-300'
                            : 'hover:bg-gray-100 dark:hover:bg-gray-800 text-gray-700 dark:text-gray-300'
                        }`}
                      >
                        <Icon className="h-4 w-4 mr-2 flex-shrink-0" />
                        <span className="text-sm truncate">{section.title}</span>
                        <ChevronRight className="h-3 w-3 ml-auto flex-shrink-0" />
                      </button>
                    );
                  })}
                </nav>
              </CardContent>
            </Card>
          </div>
        </div>

        {/* Content */}
        <div className="lg:col-span-3">
          <div className="space-y-8">
            {termsOfService.sections.map((section, index) => {
              const Icon = getIcon(section.icon);
              return (
                <motion.div
                  key={section.id}
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: index * 0.1 }}
                  id={section.id}
                  className="scroll-mt-8"
                >
                  <Card>
                    <CardHeader>
                      <CardTitle className="flex items-center text-xl">
                        <Icon className="h-6 w-6 mr-3 text-primary-600" />
                        {section.title}
                      </CardTitle>
                    </CardHeader>
                    <CardContent>
                      <div className="prose prose-gray dark:prose-invert max-w-none">
                        <p className="text-gray-700 dark:text-gray-300 leading-relaxed">
                          {section.content}
                        </p>

                        {section.subsections && (
                          <div className="mt-6 space-y-6">
                            {section.subsections.map((subsection) => (
                              <div key={subsection.id}>
                                <h4 className="text-lg font-medium text-gray-900 dark:text-white mb-2">
                                  {subsection.title}
                                </h4>
                                <p className="text-gray-700 dark:text-gray-300 leading-relaxed">
                                  {subsection.content}
                                </p>
                              </div>
                            ))}
                          </div>
                        )}

                        <div className="mt-6 pt-4 border-t border-gray-200 dark:border-gray-700">
                          <p className="text-xs text-gray-500 dark:text-gray-400">
                            Last updated: {new Date(section.lastUpdated).toLocaleDateString()}
                          </p>
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                </motion.div>
              );
            })}
          </div>

          {/* Contact Section */}
          <div className="mt-12">
            <Card>
              <CardHeader>
                <CardTitle>Questions About These Terms?</CardTitle>
              </CardHeader>
              <CardContent>
                <p className="text-gray-600 dark:text-gray-300 mb-6">
                  If you have any questions about these Terms of Service or need legal clarification, 
                  please don't hesitate to contact us.
                </p>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <Button
                    variant="outline"
                    fullWidth
                    leftIcon={<Mail className="h-5 w-5" />}
                  >
                    Email Legal Team
                  </Button>
                  <Button
                    variant="outline"
                    fullWidth
                    leftIcon={<Download className="h-5 w-5" />}
                  >
                    Download PDF
                  </Button>
                </div>
              </CardContent>
            </Card>
          </div>
        </div>
      </div>
    </div>
  );
};