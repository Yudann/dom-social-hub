"use client";

import { useState } from "react";
import { CalendarDays, X } from "lucide-react";
import TransactionCalendar from "./TransactionCalendar";

export default function TransactionCalendarDialog({
  transactionDates,
  initialFrom,
  initialTo,
}: {
  transactionDates: string[];
  initialFrom?: string;
  initialTo?: string;
}) {
  const [open, setOpen] = useState(false);

  return (
    <>
      {/* Trigger Button */}
      <button
        onClick={() => setOpen(true)}
        className="
          flex
          items-center
          gap-2
          rounded-2xl
          bg-white
          px-4
          py-3
          text-sm
          font-medium
          shadow-sm
          transition
          hover:bg-neutral-50
        "
      >
        <CalendarDays className="h-4 w-4" />
        Filter Tanggal
      </button>

      {/* Modal */}
      {open && (
        <div
          className="
            fixed
            inset-0
            z-50
            flex
            items-center
            justify-center
            bg-black/40
            px-4
            backdrop-blur-sm
          "
          onClick={() => setOpen(false)}
        >
          <div
            className="
              w-full
              max-w-lg
              rounded-3xl
              bg-white
              p-4
              shadow-xl
              sm:p-6
            "
            onClick={(e) => e.stopPropagation()}
          >
            {/* Header */}
            <div
              className="
                mb-4
                flex
                items-center
                justify-between
              "
            >
              <div>
                <h2 className="text-lg font-semibold">Filter Transaksi</h2>

                <p className="text-sm text-muted-foreground">
                  Pilih tanggal atau rentang transaksi
                </p>
              </div>

              <button
                onClick={() => setOpen(false)}
                className="
                  flex
                  h-9
                  w-9
                  items-center
                  justify-center
                  rounded-full
                  hover:bg-neutral-100
                "
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            {/* Calendar Existing */}
            <TransactionCalendar
              transactionDates={transactionDates}
              initialFrom={initialFrom}
              initialTo={initialTo}
            />
          </div>
        </div>
      )}
    </>
  );
}
