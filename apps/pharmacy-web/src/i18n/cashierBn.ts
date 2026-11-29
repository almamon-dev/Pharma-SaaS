export type ShiftPeriodKey = 'morning' | 'evening' | 'night';

const BENGALI_DIGITS = ['০', '১', '২', '৩', '৪', '৫', '৬', '৭', '৮', '৯'] as const;

export function toBnDigits(value: string | number): string {
    return String(value).replace(/\d/g, (d) => BENGALI_DIGITS[Number(d)] ?? d);
}

export function formatBnNumber(value: number | string, decimals = 0): string {
    const num = typeof value === 'number' ? value : Number(value);
    const safe = Number.isFinite(num) ? num : 0;
    const formatted = safe.toLocaleString('en-US', {
        minimumFractionDigits: decimals,
        maximumFractionDigits: decimals,
    });
    return toBnDigits(formatted);
}

export function formatBnCurrency(amount: number | string, currencySymbol = '৳'): string {
    const num = typeof amount === 'number' ? amount : Number(amount);
    const safe = Number.isFinite(num) ? num : 0;
    const formatted = safe.toLocaleString('en-US', {
        minimumFractionDigits: 2,
        maximumFractionDigits: 2,
    });
    return `${currencySymbol}${toBnDigits(formatted)}`;
}

export const cashierBn = {
    currencySymbol: '৳',
    nav: {
        stationTitle: 'ক্যাশিয়ার স্টেশন',
        posTitle: 'নতুন বিল',
        shiftsTitle: 'আমার শিফট',
    },
    shiftGate: {
        title: 'প্রথমে শিফট চালু করুন',
        subtitle: 'বিলিং ও ক্যাশ ড্রয়ার ব্যবহার করতে আপনার কাউন্টার বেছে নিয়ে শুরুর নগদ টাকা লিখুন।',
        counterLabel: 'কাউন্টার নির্বাচন করুন',
        counterPlaceholder: 'একটি কাউন্টার বেছে নিন',
        counterOccupiedLabel: 'ব্যবহৃত',
        counterFreeLabel: 'খালি',
        openingCashLabel: 'ওপেনিং ক্যাশ',
        openingCashHint: 'ড্রয়ারে থাকা শুরুর নগদ টাকা লিখুন (০ বা তার বেশি)',
        openingCashPlaceholder: '0.00',
        quickAmountsLabel: 'দ্রুত বাছাই:',
        shiftPeriodLabel: 'শিফটের সময়',
        shifts: {
            morning: 'সকাল (৮:০০ – বিকাল ৪:০০)',
            evening: 'বিকাল (৪:০০ – রাত ১২:০০)',
            night: 'রাত (১২:০০ – সকাল ৮:০০)',
        } satisfies Record<ShiftPeriodKey, string>,
        submitButton: 'শিফট চালু করুন',
        submittingButton: 'শিফট চালু হচ্ছে...',
        noCountersNotice: 'কোনো কাউন্টার নেই। আপনার অ্যাডমিনকে কাউন্টার তৈরি করতে বলুন।',
        createCounterLink: 'কাউন্টার তৈরি করুন',
        allCountersOccupiedNotice: 'এই শাখার সব কাউন্টার এখন অন্য শিফটে চালু আছে। অনুগ্রহ করে আপনার অ্যাডমিনকে জানান।',
        errors: {
            selectCounter: 'অনুগ্রহ করে একটি কাউন্টার নির্বাচন করুন।',
            invalidOpeningCash: 'ওপেনিং ক্যাশ ০ বা তার বেশি হতে হবে।',
            genericOpenError: 'শিফট চালু করা যায়নি। অনুগ্রহ করে আবার চেষ্টা করুন।',
        },
    },
    myShift: {
        title: 'আমার শিফট',
        branchFallback: 'শাখা',
        subtitleOpenPrefix: 'শিফট চালু আছে · কাউন্টার',
        subtitleClosed: 'ক্যাশ ড্রয়ার, বিরতি ও শিফট হিসাব',
        openPosButton: 'নতুন বিল',
        shiftLabels: {
            morning: 'সকাল',
            evening: 'বিকাল',
            night: 'রাত',
        } satisfies Record<ShiftPeriodKey, string>,
        dashboard: {
            drawerCash: 'ড্রয়ারে নগদ',
            openingFloatPrefix: 'ওপেনিং ক্যাশ',
            shiftSales: 'শিফটের বিক্রি',
            ordersCompleted: 'টি বিল সম্পন্ন',
            activeQueue: 'অপেক্ষমাণ অর্ডার',
            queueFull: 'পূর্ণ',
            queueIdle: 'খালি',
            queueServing: 'চলমান',
            shiftRunningSince: 'শিফট শুরু হয়েছে',
            shiftSuffix: 'শিফট',
            justStarted: 'এইমাত্র শুরু',
            running: 'চলমান',
            minutesSuffix: 'মি. চলছে',
            hoursLabel: 'ঘ.',
            statusOpen: 'চালু আছে',
            statusBreak: 'বিরতিতে',
            cashierLabel: 'ক্যাশিয়ার',
            cashierRole: 'ক্যাশিয়ার',
            shiftLabel: 'শিফট',
            startedLabel: 'শুরু',
            openingFloatLabel: 'ওপেনিং ক্যাশ',
            shiftSalesLabel: 'শিফটের বিক্রি',
            actionOpenPos: 'নতুন বিল',
            actionResumeShift: 'বিরতি শেষ করুন',
            actionCloseShift: 'শিফট বন্ধ করুন',
            actionCashMovement: 'নগদ জমা / খরচ / ফেরত',
            actionXReport: 'লাইভ এক্স-রিপোর্ট',
            actionTakeBreak: 'বিরতি নিন',
            paymentBreakdownTitle: 'পেমেন্ট মাধ্যম অনুযায়ী বিক্রি',
            paymentBreakdownSubtitle: 'বর্তমান শিফটের কালেকশন বিভাজন',
            methods: {
                cash: 'নগদ',
                card: 'কার্ড',
                bkash: 'বিকাশ',
                nagad: 'নগদ (মোবাইল)',
            },
            highestMethod: 'সবচেয়ে বেশি মাধ্যম',
            noSalesYet: 'এখনো কোনো বিক্রি হয়নি',
            recentOrdersTitle: 'সাম্প্রতিক বিল',
            recentOrdersSubtitle: 'এই শিফটে সম্পন্ন সর্বশেষ বিলসমূহ',
            noOrdersTitle: 'এই শিফটে এখনো কোনো বিল হয়নি',
            noOrdersSubtitle: 'নতুন বিল স্ক্রিনে গিয়ে ওষুধ যোগ করুন ও প্রথম বিল সম্পন্ন করুন।',
            startFirstSale: 'প্রথম বিল শুরু করুন',
            walkInCustomer: 'সাধারণ ক্রেতা',
            itemUnit: 'টি আইটেম',
            showingLatestPrefix: 'সর্বশেষ',
            showingLatestSuffix: 'টি বিল দেখানো হচ্ছে',
            readyForBilling: 'বিলিংয়ের জন্য প্রস্তুত',
            goToPos: 'নতুন বিলে যান →',
        },
        history: {
            title: 'আমার শিফট ইতিহাস ও জেড-রিপোর্ট',
            recordsSuffix: 'টি রেকর্ড',
            emptyTitle: 'এখনো কোনো শিফটের ইতিহাস নেই।',
            columns: {
                counter: 'কাউন্টার',
                cashier: 'ক্যাশিয়ার',
                shift: 'শিফট',
                timing: 'সময়',
                openingFloat: 'ওপেনিং ক্যাশ',
                sales: 'বিক্রি',
                countedCash: 'গোনা নগদ',
                discrepancy: 'ঘাটতি / বেশি',
                status: 'অবস্থা',
            },
            closedPrefix: 'বন্ধ:',
            inProgress: 'চলমান',
            statusOpen: 'চালু',
            statusClosed: 'বন্ধ',
            forceClosed: 'সুপারভাইজার বন্ধ',
            zReportButton: 'জেড-রিপোর্ট',
            xReportButton: 'এক্স-রিপোর্ট',
            matchedZero: '০.০০ (সঠিক)',
        },
        closeShiftModal: {
            titlePrefix: 'শিফট বন্ধ করুন ·',
            subtitleTo: 'থেকে',
            openingFloat: 'ওপেনিং ক্যাশ',
            cashSales: 'নগদ বিক্রি',
            cashIn: 'নগদ জমা',
            cashOut: 'নগদ খরচ / সেফ ড্রপ',
            cashRefunds: 'নগদ ফেরত',
            expectedCash: 'সিস্টেম অনুযায়ী প্রত্যাশিত নগদ',
            countedCashLabel: 'ড্রয়ারে গোনা নগদ টাকা',
            countByNotes: 'নোট অনুযায়ী গুনুন',
            hideNoteCounter: 'নোট কাউন্টার লুকান',
            discrepancyMatched: 'হিসাব ঠিক আছে (কোনো পার্থক্য নেই)',
            discrepancySurplus: 'বেশি আছে (উদ্বৃত্ত)',
            discrepancyShort: 'ঘাটতি আছে (কম)',
            reasonLabel: 'নোট / কারণ',
            reasonRequiredHint: 'পার্থক্য থাকলে কারণ লেখা বাধ্যতামূলক',
            reasonPlaceholder: 'যেমন: খুচরা টাকা কম/বেশি হওয়ার কারণ লিখুন...',
            nonCashInfo: 'নন-ক্যাশ (তথ্যের জন্য): মোবাইল ব্যাংকিং',
            cardLabel: 'কার্ড',
            cancel: 'বাতিল',
            submit: 'শিফট বন্ধ ও জেড-রিপোর্ট',
            submitting: 'শিফট বন্ধ হচ্ছে...',
            alertMissingCash: 'অনুগ্রহ করে ড্রয়ারে গোনা নগদ টাকার পরিমাণ লিখুন।',
            alertMissingNote: 'হিসাবে ঘাটতি বা বেশি থাকলে কারণ লেখা বাধ্যতামূলক।',
            alertFailed: 'শিফট বন্ধ করা যায়নি। আবার চেষ্টা করুন।',
        },
        cashMovementModal: {
            titlePrefix: 'ক্যাশ ড্রয়ার এন্ট্রি ·',
            subtitle: 'নগদ জমা, খরচ, সেফ ড্রপ বা ফেরতের হিসাব লিখুন',
            submitPrefix: 'সংরক্ষণ করুন:',
            amountLabel: 'পরিমাণ (৳)',
            referenceLabel: 'রেফারেন্স / ভাউচার নং',
            referencePlaceholder: 'যেমন: INV-00042 / ভাউচার #১২',
            reasonLabel: 'কারণ',
            reasonHint: 'অডিটের জন্য বাধ্যতামূলক',
            notesLabel: 'অতিরিক্ত নোট',
            notesPlaceholder: 'ঐচ্ছিক মন্তব্য লিখুন...',
            currentExpected: 'বর্তমান প্রত্যাশিত নগদ:',
            adjustmentSuffix: 'সমন্বয়:',
            projectedExpected: 'এন্ট্রির পর ড্রয়ারে প্রত্যাশিত নগদ:',
            alertFailed: 'ক্যাশ এন্ট্রি সংরক্ষণ করা যায়নি।',
            options: {
                cash_in: {
                    label: 'নগদ জমা',
                    subtitle: 'ভাঙতি বা অতিরিক্ত ফ্লোট যোগ',
                    placeholder: 'যেমন: ম্যানেজারের কাছ থেকে ভাঙতি টাকা গ্রহণ',
                },
                cash_out: {
                    label: 'নগদ খরচ',
                    subtitle: 'খুচরা খরচ বা পরিশোধ',
                    placeholder: 'যেমন: কুরিয়ার বা পানি খরচ',
                },
                safe_drop: {
                    label: 'সেফ ড্রপ',
                    subtitle: 'অতিরিক্ত নগদ ভল্টে জমা',
                    placeholder: 'যেমন: সুপারভাইজারের কাছে অতিরিক্ত টাকা হস্তান্তর',
                },
                cash_refund: {
                    label: 'নগদ ফেরত',
                    subtitle: 'ক্রেতাকে নগদ রিফান্ড',
                    placeholder: 'যেমন: ওষুধ ফেরতের নগদ টাকা প্রদান',
                },
            },
        },
        takeBreakModal: {
            titlePrefix: 'বিরতি মোড ·',
            subtitle: 'বিরতিতে কাউন্টার সাময়িকভাবে লক থাকবে',
            selectLabel: 'বিরতির কারণ বেছে নিন',
            notesLabel: 'অতিরিক্ত নোট (ঐচ্ছিক)',
            notesPlaceholder: 'যেমন: ১৫ মিনিট পর ফিরব',
            lockNoticeTitle: 'টার্মিনাল লক সুরক্ষা:',
            lockNoticeBody: 'বিরতির সময় নতুন বিল করা যাবে না এবং ফিরে এসে ৪-সংখ্যার পিন দিয়ে আনলক করতে হবে।',
            cancel: 'বাতিল',
            submit: 'বিরতি শুরু ও লক করুন',
            submitting: 'বিরতি চালু হচ্ছে...',
            alertFailed: 'বিরতি চালু করা যায়নি।',
            presets: {
                tea: { label: 'চা বিরতি', desc: '১০-১৫ মিনিট বিশ্রাম' },
                prayer: { label: 'নামাজ বিরতি', desc: '১৫-২০ মিনিট নামাজের বিরতি' },
                lunch: { label: 'খাবারের বিরতি', desc: '৩০-৪৫ মিনিট খাবারের বিরতি' },
                audit: { label: 'ক্যাশ অডিট', desc: 'শিফট ড্রয়ার হিসাব যাচাই' },
            },
        },
        resumeModal: {
            titlePrefix: 'কাউন্টার আনলক করুন ·',
            descriptionPrefix: 'কাউন্টারটি এখন বিরতিতে আছে',
            descriptionSuffix: '। চালু করতে আপনার ৪-সংখ্যার পিন লিখুন।',
            pinPlaceholder: 'ক্যাশিয়ার পিন লিখুন',
            cancel: 'বাতিল',
            submit: 'টার্মিনাল আনলক করুন',
            submitting: 'আনলক হচ্ছে...',
        },
        zReportModal: {
            reportTypeZ: 'জেড-রিপোর্ট',
            reportTypeX: 'এক্স-রিপোর্ট (লাইভ)',
            loadingTitle: 'শিফট রিপোর্ট লোড হচ্ছে...',
            defaultTitle: 'শিফট হিসাব রিপোর্ট',
            closedSubtitle: 'শিফট শেষের স্থায়ী ক্যাশ ড্রয়ার ও জেড-রিপোর্ট রেকর্ড',
            openSubtitle: 'চলমান শিফটের লাইভ এক্স-রিপোর্ট',
            a4Button: 'এ৪ প্রিন্ট',
            thermalButton: '৮০মিমি থার্মাল',
            printButton: 'প্রিন্ট',
            counterLabel: 'কাউন্টার:',
            shiftLabel: 'শিফট:',
            cashierLabel: 'ক্যাশিয়ার:',
            durationLabel: 'সময়কাল:',
            openedLabel: 'শুরু:',
            closedLabel: 'শেষ:',
            inProgress: 'চলমান',
            forceClosedBy: 'জোরপূর্বক বন্ধ করেছেন:',
            closedBy: 'বন্ধ করেছেন:',
            forceCloseReason: 'বন্ধের কারণ:',
            sectionSalesPrefix: '১. বিক্রি ও পেমেন্ট মাধ্যম',
            billsSuffix: 'টি বিল',
            cashSales: 'নগদ বিক্রি (ফেরত বাদে)',
            cardSales: 'কার্ড পেমেন্ট',
            mobileSales: 'মোবাইল ব্যাংকিং (বিকাশ / নগদ / রকেট)',
            totalSales: 'মোট শিফট বিক্রি',
            sectionDrawer: '২. ক্যাশ ড্রয়ারের হিসাব',
            openingFloat: 'ওপেনিং ক্যাশ',
            cashReceived: '(+) নগদ পেমেন্ট প্রাপ্তি',
            cashIn: '(+) নগদ জমা',
            cashOut: '(−) নগদ খরচ',
            safeDrops: '(−) ভল্টে সেফ ড্রপ',
            cashRefunds: '(−) নগদ রিফান্ড',
            expectedCash: 'সিস্টেম প্রত্যাশিত নগদ',
            countedCash: 'গোনা নগদ টাকা',
            balanced: 'হিসাব ১০০% সঠিক আছে',
            surplus: 'অতিরিক্ত নগদ (বেশি)',
            shortage: 'নগদ ঘাটতি (কম)',
            sectionNotes: '৩. নোট অনুযায়ী গণনা',
            sectionMovements: 'ক্যাশ ড্রয়ার এন্ট্রি',
            breaksTaken: 'মোট বিরতি',
            minsUnit: 'মিনিট',
            hoursUnit: 'ঘণ্টা',
            closingNote: 'সমাপ্তি নোট:',
            cashierSignature: 'ক্যাশিয়ারের স্বাক্ষর',
            managerSignature: 'ম্যানেজার / অডিটর স্বাক্ষর',
            verifiedBy: 'যাচাইকারী',
            footerGenerated: 'তৈরির সময়:',
            loadError: 'শিফট রিপোর্ট লোড করা যায়নি।',
        },
    },
} as const;

export function tCashier<T = string>(path: string, fallback?: T): T {
    const parts = path.split('.');
    let current: unknown = cashierBn;
    for (const part of parts) {
        if (current && typeof current === 'object' && part in (current as Record<string, unknown>)) {
            current = (current as Record<string, unknown>)[part];
        } else {
            return (fallback ?? (path as unknown)) as T;
        }
    }
    return current as T;
}

