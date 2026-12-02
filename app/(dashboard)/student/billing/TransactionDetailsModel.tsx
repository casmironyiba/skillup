import { ITransaction } from "@/types/user";
import { BookOpen, Download, RefreshCw, XCircle } from "lucide-react";
import { JSX } from "react";

interface Props {
  selectedTransaction: ITransaction | null;
  setSelectedTransaction: React.Dispatch<React.SetStateAction<ITransaction | null>>;
  getStatusIcon: (status: ITransaction["status"]) => React.ReactNode;
  getStatusBadge: (status: ITransaction["status"]) => string;
  formatCurrency: (amount: number, currency?: string) => string;
  formatDate: (date: any) => string;
  handlePaymentRetry: (transactionId: string) => void;
  isProcessingPayment: boolean;
  handleDownloadInvoice: (transactionId: string) => void;
}

const TransactionDetailModal = ({
  selectedTransaction,
  setSelectedTransaction,
  getStatusIcon,
  getStatusBadge,
  formatCurrency,
  formatDate,
  handlePaymentRetry,
  isProcessingPayment,
  handleDownloadInvoice,
}: Props): JSX.Element | null => {
  if (!selectedTransaction) return null;

  return (
    <div className="fixed inset-0 bg-black bg-opacity-60 flex items-center justify-center z-50 p-4 backdrop-blur-sm">
      <div className="bg-white dark:bg-gray-800 rounded-2xl shadow-2xl max-w-2xl w-full max-h-[90vh] overflow-y-auto">
        <div className="p-6 border-b border-gray-200 dark:border-gray-700 flex items-center justify-between">
          <h3 className="text-xl font-bold text-gray-900 dark:text-white">Transaction Details</h3>
          <button
            onClick={() => setSelectedTransaction(null)}
            className="p-2 hover:bg-gray-100 dark:hover:bg-gray-700 rounded-lg transition-colors"
          >
            <XCircle className="w-5 h-5 text-gray-500" />
          </button>
        </div>

        <div className="p-6 space-y-6">
          {/* Header */}
          <div className="flex items-start justify-between">
            <div className="flex items-center space-x-4">
              <div className="w-16 h-16 bg-gradient-to-br from-blue-500 to-purple-600 rounded-2xl flex items-center justify-center">
                <BookOpen className="w-8 h-8 text-white" />
              </div>
              <div>
                <h4 className="text-lg font-semibold text-gray-900 dark:text-white">
                  {selectedTransaction.courseName || selectedTransaction.subscriptionType}
                </h4>
                {selectedTransaction.instructor && (
                  <p className="text-gray-600 dark:text-gray-400">by {selectedTransaction.instructor}</p>
                )}
                <div className="flex items-center space-x-2 mt-2">
                  {getStatusIcon(selectedTransaction.status)}
                  <span className={getStatusBadge(selectedTransaction.status)}>
                    {selectedTransaction.status}
                  </span>
                </div>
              </div>
            </div>
            <div className="text-right">
              <p className="text-2xl font-bold text-gray-900 dark:text-white">
                {formatCurrency(selectedTransaction.amount)}
              </p>
              <p className="text-sm text-gray-600 dark:text-gray-400">via {selectedTransaction.gateway}</p>
            </div>
          </div>

          {/* Details Grid */}
          <div className="grid grid-cols-2 gap-6">
            <div className="space-y-4">
              <div>
                <label className="text-sm font-medium text-gray-500 dark:text-gray-400">Transaction ID</label>
                <p className="text-gray-900 dark:text-white font-mono text-sm">{selectedTransaction.id}</p>
              </div>
              <div>
                <label className="text-sm font-medium text-gray-500 dark:text-gray-400">Date</label>
                <p className="text-gray-900 dark:text-white">{formatDate(selectedTransaction.createdAt)}</p>
              </div>
              <div>
                <label className="text-sm font-medium text-gray-500 dark:text-gray-400">Payment Method</label>
                <p className="text-gray-900 dark:text-white capitalize">{selectedTransaction.paymentMethod}</p>
              </div>
            </div>
            <div className="space-y-4">
              <div>
                <label className="text-sm font-medium text-gray-500 dark:text-gray-400">Type</label>
                <p className="text-gray-900 dark:text-white capitalize">{selectedTransaction.type}</p>
              </div>
              <div>
                <label className="text-sm font-medium text-gray-500 dark:text-gray-400">Currency</label>
                <p className="text-gray-900 dark:text-white">{selectedTransaction.currency}</p>
              </div>
              {selectedTransaction.nextBilling && (
                <div>
                  <label className="text-sm font-medium text-gray-500 dark:text-gray-400">Next Billing</label>
                  <p className="text-gray-900 dark:text-white">{formatDate(selectedTransaction.nextBilling)}</p>
                </div>
              )}
            </div>
          </div>

          {/* Actions */}
          <div className="flex justify-end space-x-3 pt-4 border-t border-gray-200 dark:border-gray-700">
            {selectedTransaction.status === "failed" && (
              <button
                onClick={() => handlePaymentRetry(selectedTransaction.id!)}
                disabled={isProcessingPayment}
                className="bg-blue-600 hover:bg-blue-700 disabled:opacity-50 text-white px-4 py-2 rounded-lg font-medium transition-colors flex items-center"
              >
                {isProcessingPayment && <RefreshCw className="w-4 h-4 mr-2 animate-spin" />}
                Retry Payment
              </button>
            )}
            {selectedTransaction.status === "success" && (
              <button
                onClick={() => handleDownloadInvoice(selectedTransaction.id!)}
                className="bg-gray-600 hover:bg-gray-700 text-white px-4 py-2 rounded-lg font-medium transition-colors flex items-center"
              >
                <Download className="w-4 h-4 mr-2" />
                Download Invoice
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

export default TransactionDetailModal;

