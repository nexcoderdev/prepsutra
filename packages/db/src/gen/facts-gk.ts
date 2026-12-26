/** Curated general-knowledge fact tables (static facts only — nothing that changes year to year). */
import type { FactTable, PairTable } from "./facts";

const pair = (p: Omit<PairTable, "kind" | "lang">): PairTable => ({ kind: "pair", lang: "bi", ...p });

const STATE_CAPITALS = pair({
  qEn: (s) => `What is the capital of ${s}?`,
  qHi: (s) => `${s} की राजधानी क्या है?`,
  rows: `
    Arunachal Pradesh|अरुणाचल प्रदेश|Itanagar|ईटानगर
    Assam|असम|Dispur|दिसपुर
    Bihar|बिहार|Patna|पटना
    Chhattisgarh|छत्तीसगढ़|Raipur|रायपुर
    Goa|गोवा|Panaji|पणजी
    Gujarat|गुजरात|Gandhinagar|गांधीनगर
    Himachal Pradesh|हिमाचल प्रदेश|Shimla|शिमला
    Jharkhand|झारखंड|Ranchi|राँची
    Karnataka|कर्नाटक|Bengaluru|बेंगलुरु
    Kerala|केरल|Thiruvananthapuram|तिरुवनंतपुरम
    Madhya Pradesh|मध्य प्रदेश|Bhopal|भोपाल
    Maharashtra|महाराष्ट्र|Mumbai|मुंबई
    Manipur|मणिपुर|Imphal|इंफाल
    Meghalaya|मेघालय|Shillong|शिलांग
    Mizoram|मिज़ोरम|Aizawl|आइज़ोल
    Nagaland|नागालैंड|Kohima|कोहिमा
    Odisha|ओडिशा|Bhubaneswar|भुवनेश्वर
    Rajasthan|राजस्थान|Jaipur|जयपुर
    Sikkim|सिक्किम|Gangtok|गंगटोक
    Tamil Nadu|तमिलनाडु|Chennai|चेन्नई
    Telangana|तेलंगाना|Hyderabad|हैदराबाद
    Tripura|त्रिपुरा|Agartala|अगरतला
    Uttar Pradesh|उत्तर प्रदेश|Lucknow|लखनऊ
    West Bengal|पश्चिम बंगाल|Kolkata|कोलकाता`,
});

const NATIONAL_SYMBOLS = pair({
  qEn: (s) => `What is the ${s} of India?`,
  qHi: (s) => `भारत का ${s} क्या है?`,
  rows: `
    national animal|राष्ट्रीय पशु|Tiger|बाघ
    national bird|राष्ट्रीय पक्षी|Peacock (Indian peafowl)|मोर
    national flower|राष्ट्रीय पुष्प|Lotus|कमल
    national tree|राष्ट्रीय वृक्ष|Banyan|बरगद
    national aquatic animal|राष्ट्रीय जलीय जीव|Ganges river dolphin|गंगा डॉल्फ़िन
    national fruit|राष्ट्रीय फल|Mango|आम
    national heritage animal|राष्ट्रीय धरोहर पशु|Elephant|हाथी
    national river|राष्ट्रीय नदी|Ganga|गंगा
    national song|राष्ट्रीय गीत|Vande Mataram|वंदे मातरम्
    national anthem|राष्ट्रगान|Jana Gana Mana|जन गण मन`,
});

const CURRENCIES = pair({
  qEn: (s) => `What is the currency of ${s}?`,
  qHi: (s) => `${s} की मुद्रा क्या है?`,
  rows: `
    Japan|जापान|Yen|येन
    China|चीन|Renminbi (Yuan)|रेनमिनबी (युआन)
    Bangladesh|बांग्लादेश|Taka|टका
    Russia|रूस|Ruble|रूबल
    Saudi Arabia|सऊदी अरब|Riyal|रियाल
    South Africa|दक्षिण अफ्रीका|Rand|रैंड
    Thailand|थाईलैंड|Baht|बाहत
    Malaysia|मलेशिया|Ringgit|रिंगिट
    Indonesia|इंडोनेशिया|Rupiah|रुपिया
    Myanmar|म्यांमार|Kyat|क्यात
    Bhutan|भूटान|Ngultrum|न्गुलट्रम
    Afghanistan|अफ़ग़ानिस्तान|Afghani|अफ़ग़ानी
    United Kingdom|यूनाइटेड किंगडम|Pound sterling|पाउंड स्टर्लिंग
    South Korea|दक्षिण कोरिया|Won|वॉन`,
});

const WORLD_CAPITALS = pair({
  qEn: (s) => `What is the capital of ${s}?`,
  qHi: (s) => `${s} की राजधानी क्या है?`,
  rEn: (c) => `${c} is the capital of which country?`,
  rHi: (c) => `${c} किस देश की राजधानी है?`,
  rows: `
    Australia|ऑस्ट्रेलिया|Canberra|कैनबरा
    Canada|कनाडा|Ottawa|ओटावा
    Brazil|ब्राज़ील|Brasilia|ब्रासीलिया
    Japan|जापान|Tokyo|टोक्यो
    Nepal|नेपाल|Kathmandu|काठमांडू
    Bhutan|भूटान|Thimphu|थिम्पू
    Bangladesh|बांग्लादेश|Dhaka|ढाका
    Afghanistan|अफ़ग़ानिस्तान|Kabul|काबुल
    Egypt|मिस्र|Cairo|काहिरा
    Turkey|तुर्किये|Ankara|अंकारा
    Russia|रूस|Moscow|मॉस्को
    France|फ़्रांस|Paris|पेरिस
    Germany|जर्मनी|Berlin|बर्लिन
    Italy|इटली|Rome|रोम
    Spain|स्पेन|Madrid|मैड्रिड
    Argentina|अर्जेंटीना|Buenos Aires|ब्यूनस आयर्स
    Kenya|केन्या|Nairobi|नैरोबी
    Indonesia|इंडोनेशिया|Jakarta|जकार्ता
    Thailand|थाईलैंड|Bangkok|बैंकॉक
    Iran|ईरान|Tehran|तेहरान`,
});

const ORG_HQ = pair({
  qEn: (s) => `Where is the headquarters of the ${s}?`,
  qHi: (s) => `${s} का मुख्यालय कहाँ है?`,
  rows: `
    World Health Organization (WHO)|विश्व स्वास्थ्य संगठन (WHO)|Geneva|जिनेवा
    UNESCO|यूनेस्को (UNESCO)|Paris|पेरिस
    International Monetary Fund (IMF)|अंतरराष्ट्रीय मुद्रा कोष (IMF)|Washington, D.C.|वाशिंगटन डी.सी.
    World Trade Organization (WTO)|विश्व व्यापार संगठन (WTO)|Geneva|जिनेवा
    UNICEF|यूनिसेफ (UNICEF)|New York|न्यूयॉर्क
    Food and Agriculture Organization (FAO)|खाद्य एवं कृषि संगठन (FAO)|Rome|रोम
    International Atomic Energy Agency (IAEA)|अंतरराष्ट्रीय परमाणु ऊर्जा एजेंसी (IAEA)|Vienna|वियना
    Interpol|इंटरपोल|Lyon|ल्योन
    ASEAN Secretariat|आसियान सचिवालय|Jakarta|जकार्ता
    SAARC Secretariat|सार्क सचिवालय|Kathmandu|काठमांडू
    NATO|नाटो (NATO)|Brussels|ब्रुसेल्स
    Asian Development Bank (ADB)|एशियाई विकास बैंक (ADB)|Manila|मनीला
    New Development Bank (BRICS)|न्यू डेवलपमेंट बैंक (ब्रिक्स)|Shanghai|शंघाई
    International Court of Justice|अंतरराष्ट्रीय न्यायालय|The Hague|हेग`,
});

const BOOKS = pair({
  qEn: (s) => `Who wrote '${s}'?`,
  qHi: (s) => `'${s}' के लेखक कौन हैं?`,
  rows: `
    The Discovery of India|द डिस्कवरी ऑफ इंडिया|Jawaharlal Nehru|जवाहरलाल नेहरू
    Gitanjali|गीतांजलि|Rabindranath Tagore|रवींद्रनाथ टैगोर
    Wings of Fire|विंग्स ऑफ फायर|A.P.J. Abdul Kalam|ए.पी.जे. अब्दुल कलाम
    My Experiments with Truth|सत्य के साथ मेरे प्रयोग|Mahatma Gandhi|महात्मा गांधी
    The Guide|द गाइड|R.K. Narayan|आर.के. नारायण
    The God of Small Things|द गॉड ऑफ स्मॉल थिंग्स|Arundhati Roy|अरुंधति रॉय
    Midnight's Children|मिडनाइट्स चिल्ड्रन|Salman Rushdie|सलमान रुश्दी
    India Wins Freedom|इंडिया विन्स फ्रीडम|Maulana Abul Kalam Azad|मौलाना अबुल कलाम आज़ाद
    Anandamath|आनंदमठ|Bankim Chandra Chattopadhyay|बंकिम चंद्र चट्टोपाध्याय
    Arthashastra|अर्थशास्त्र|Kautilya|कौटिल्य
    Abhijnanashakuntalam|अभिज्ञानशाकुंतलम्|Kalidasa|कालिदास
    Panchatantra|पंचतंत्र|Vishnu Sharma|विष्णु शर्मा
    Indica|इंडिका|Megasthenes|मेगस्थनीज़
    Akbarnama|अकबरनामा|Abul Fazl|अबुल फ़ज़ल
    Hamlet|हैमलेट|William Shakespeare|विलियम शेक्सपियर
    War and Peace|वॉर एंड पीस|Leo Tolstoy|लियो टॉल्स्टॉय
    Das Kapital|दास कैपिटल|Karl Marx|कार्ल मार्क्स
    The White Tiger|द व्हाइट टाइगर|Aravind Adiga|अरविंद अडिगा
    A Suitable Boy|ए सूटेबल बॉय|Vikram Seth|विक्रम सेठ
    Train to Pakistan|ट्रेन टू पाकिस्तान|Khushwant Singh|खुशवंत सिंह
    Untouchable|अनटचेबल|Mulk Raj Anand|मुल्क राज आनंद
    Harshacharita|हर्षचरित|Banabhatta|बाणभट्ट
    Rajatarangini|राजतरंगिणी|Kalhana|कल्हण
    Gita Rahasya|गीता रहस्य|Bal Gangadhar Tilak|बाल गंगाधर तिलक
    Poverty and Un-British Rule in India|पॉवर्टी एंड अन-ब्रिटिश रूल इन इंडिया|Dadabhai Naoroji|दादाभाई नौरोजी`,
});

const DAYS = pair({
  qEn: (s) => `${s} is observed on which date?`,
  qHi: (s) => `${s} किस तारीख को मनाया जाता है?`,
  rEn: (d) => `Which day is observed on ${d}?`,
  rHi: (d) => `${d} को कौन-सा दिवस मनाया जाता है?`,
  rows: `
    World Environment Day|विश्व पर्यावरण दिवस|5 June|5 जून
    International Day of Yoga|अंतरराष्ट्रीय योग दिवस|21 June|21 जून
    National Science Day|राष्ट्रीय विज्ञान दिवस|28 February|28 फ़रवरी
    Teachers' Day in India|भारत में शिक्षक दिवस|5 September|5 सितंबर
    Children's Day in India|भारत में बाल दिवस|14 November|14 नवंबर
    World Health Day|विश्व स्वास्थ्य दिवस|7 April|7 अप्रैल
    Human Rights Day|मानवाधिकार दिवस|10 December|10 दिसंबर
    World AIDS Day|विश्व एड्स दिवस|1 December|1 दिसंबर
    International Women's Day|अंतरराष्ट्रीय महिला दिवस|8 March|8 मार्च
    National Youth Day|राष्ट्रीय युवा दिवस|12 January|12 जनवरी
    Hindi Diwas|हिंदी दिवस|14 September|14 सितंबर
    Constitution Day|संविधान दिवस|26 November|26 नवंबर
    National Sports Day|राष्ट्रीय खेल दिवस|29 August|29 अगस्त
    World Water Day|विश्व जल दिवस|22 March|22 मार्च
    Earth Day|पृथ्वी दिवस|22 April|22 अप्रैल
    World Population Day|विश्व जनसंख्या दिवस|11 July|11 जुलाई
    International Literacy Day|अंतरराष्ट्रीय साक्षरता दिवस|8 September|8 सितंबर
    Army Day|थल सेना दिवस|15 January|15 जनवरी
    Air Force Day|वायु सेना दिवस|8 October|8 अक्टूबर
    Navy Day|नौसेना दिवस|4 December|4 दिसंबर
    National Voters' Day|राष्ट्रीय मतदाता दिवस|25 January|25 जनवरी
    World Ozone Day|विश्व ओज़ोन दिवस|16 September|16 सितंबर
    National Unity Day|राष्ट्रीय एकता दिवस|31 October|31 अक्टूबर
    Engineers' Day in India|भारत में अभियंता दिवस|15 September|15 सितंबर
    National Mathematics Day|राष्ट्रीय गणित दिवस|22 December|22 दिसंबर
    World Tourism Day|विश्व पर्यटन दिवस|27 September|27 सितंबर`,
});

const TROPHIES = pair({
  qEn: (s) => `The ${s} is associated with which sport?`,
  qHi: (s) => `${s} किस खेल से संबंधित है?`,
  rows: `
    Durand Cup|डूरंड कप|Football|फ़ुटबॉल
    Santosh Trophy|संतोष ट्रॉफ़ी|Football|फ़ुटबॉल
    Ranji Trophy|रणजी ट्रॉफ़ी|Cricket|क्रिकेट
    Duleep Trophy|दलीप ट्रॉफ़ी|Cricket|क्रिकेट
    Thomas Cup|थॉमस कप|Badminton|बैडमिंटन
    Uber Cup|उबेर कप|Badminton|बैडमिंटन
    Davis Cup|डेविस कप|Tennis|टेनिस
    Ryder Cup|राइडर कप|Golf|गोल्फ़
    Beighton Cup|बेटन कप|Hockey|हॉकी
    Stanley Cup|स्टेनली कप|Ice hockey|आइस हॉकी`,
});

const PLAYERS = pair({
  qEn: (s) => `How many players does each team have on court/field in ${s}?`,
  qHi: (s) => `${s} में प्रत्येक टीम के कितने खिलाड़ी मैदान/कोर्ट पर होते हैं?`,
  rows: `
    basketball|बास्केटबॉल|5|5
    volleyball|वॉलीबॉल|6|6
    kabaddi|कबड्डी|7|7
    polo|पोलो|4|4
    cricket|क्रिकेट|11|11`,
});

const AWARDS = pair({
  qEn: (s) => `The ${s} is given in which field?`,
  qHi: (s) => `${s} किस क्षेत्र में दिया जाता है?`,
  rows: `
    Dadasaheb Phalke Award|दादासाहेब फाल्के पुरस्कार|Cinema|सिनेमा
    Jnanpith Award|ज्ञानपीठ पुरस्कार|Literature|साहित्य
    Pulitzer Prize|पुलित्ज़र पुरस्कार|Journalism|पत्रकारिता
    Dronacharya Award|द्रोणाचार्य पुरस्कार|Sports coaching|खेल प्रशिक्षण
    Shanti Swarup Bhatnagar Prize|शांति स्वरूप भटनागर पुरस्कार|Science and technology|विज्ञान व प्रौद्योगिकी
    Grammy Award|ग्रैमी पुरस्कार|Music|संगीत
    Abel Prize|एबेल पुरस्कार|Mathematics|गणित
    Pritzker Prize|प्रित्ज़कर पुरस्कार|Architecture|वास्तुकला`,
});

const DANCES = pair({
  qEn: (s) => `${s} is a dance form mainly associated with which state?`,
  qHi: (s) => `${s} मुख्यतः किस राज्य का नृत्य है?`,
  rows: `
    Bharatanatyam|भरतनाट्यम|Tamil Nadu|तमिलनाडु
    Kathakali|कथकली|Kerala|केरल
    Mohiniyattam|मोहिनीअट्टम|Kerala|केरल
    Kuchipudi|कुचिपुड़ी|Andhra Pradesh|आंध्र प्रदेश
    Odissi|ओडिसी|Odisha|ओडिशा
    Sattriya|सत्रिया|Assam|असम
    Bihu|बिहू|Assam|असम
    Garba|गरबा|Gujarat|गुजरात
    Bhangra|भांगड़ा|Punjab|पंजाब
    Giddha|गिद्दा|Punjab|पंजाब
    Ghoomar|घूमर|Rajasthan|राजस्थान
    Kalbelia|कालबेलिया|Rajasthan|राजस्थान
    Lavani|लावणी|Maharashtra|महाराष्ट्र
    Yakshagana|यक्षगान|Karnataka|कर्नाटक
    Nati|नाटी|Himachal Pradesh|हिमाचल प्रदेश
    Raut Nacha|राउत नाचा|Chhattisgarh|छत्तीसगढ़`,
});

const FESTIVALS = pair({
  qEn: (s) => `The ${s} is mainly associated with which state/UT?`,
  qHi: (s) => `${s} मुख्यतः किस राज्य/केंद्रशासित प्रदेश से संबंधित है?`,
  rows: `
    Onam festival|ओणम पर्व|Kerala|केरल
    Pongal festival|पोंगल पर्व|Tamil Nadu|तमिलनाडु
    Hornbill Festival|हॉर्नबिल महोत्सव|Nagaland|नागालैंड
    Lohri festival|लोहड़ी पर्व|Punjab|पंजाब
    Gudi Padwa festival|गुड़ी पड़वा पर्व|Maharashtra|महाराष्ट्र
    Hemis Festival|हेमिस महोत्सव|Ladakh|लद्दाख
    Wangala festival|वांगला पर्व|Meghalaya|मेघालय
    Nuakhai festival|नुआखाई पर्व|Odisha|ओडिशा
    Pushkar Fair|पुष्कर मेला|Rajasthan|राजस्थान
    Sarhul festival|सरहुल पर्व|Jharkhand|झारखंड
    Bathukamma festival|बतुकम्मा पर्व|Telangana|तेलंगाना
    Chhath festival|छठ पर्व|Bihar|बिहार`,
});

const MONUMENTS = pair({
  qEn: (s) => `In which city is the ${s} located?`,
  qHi: (s) => `${s} किस शहर में स्थित है?`,
  rEn: (c) => `Which of these monuments is located in ${c}?`,
  rHi: (c) => `इनमें से कौन-सा स्मारक ${c} में स्थित है?`,
  rows: `
    Charminar|चारमीनार|Hyderabad|हैदराबाद
    Gateway of India|गेटवे ऑफ इंडिया|Mumbai|मुंबई
    Hawa Mahal|हवा महल|Jaipur|जयपुर
    Victoria Memorial|विक्टोरिया मेमोरियल|Kolkata|कोलकाता
    Qutub Minar|कुतुब मीनार|Delhi|दिल्ली
    Gol Gumbaz|गोल गुंबज़|Vijayapura (Bijapur)|विजयपुरा (बीजापुर)
    Taj Mahal|ताजमहल|Agra|आगरा
    Buland Darwaza|बुलंद दरवाज़ा|Fatehpur Sikri|फ़तेहपुर सीकरी
    Golden Temple|स्वर्ण मंदिर|Amritsar|अमृतसर
    Meenakshi Temple|मीनाक्षी मंदिर|Madurai|मदुरै`,
});

// ------------------------------------------------------------------ history
const ANCIENT_QA: FactTable = {
  kind: "qa",
  rows: `
    Where was Gautama Buddha born?|गौतम बुद्ध का जन्म कहाँ हुआ था?|Lumbini|लुम्बिनी|Bodh Gaya;Sarnath;Kushinagar;Vaishali|बोधगया;सारनाथ;कुशीनगर;वैशाली
    Where did Gautama Buddha attain enlightenment?|गौतम बुद्ध को ज्ञान की प्राप्ति कहाँ हुई?|Bodh Gaya|बोधगया|Lumbini;Sarnath;Kushinagar;Rajgir|लुम्बिनी;सारनाथ;कुशीनगर;राजगीर
    Where did Gautama Buddha deliver his first sermon?|गौतम बुद्ध ने अपना पहला उपदेश कहाँ दिया?|Sarnath|सारनाथ|Bodh Gaya;Lumbini;Kushinagar;Shravasti|बोधगया;लुम्बिनी;कुशीनगर;श्रावस्ती
    Where did Gautama Buddha attain mahaparinirvana?|गौतम बुद्ध को महापरिनिर्वाण कहाँ प्राप्त हुआ?|Kushinagar|कुशीनगर|Sarnath;Bodh Gaya;Lumbini;Vaishali|सारनाथ;बोधगया;लुम्बिनी;वैशाली
    Mahavira was which Tirthankara of Jainism?|महावीर जैन धर्म के कौन-से तीर्थंकर थे?|24th|24वें|1st;23rd;22nd;12th|पहले;23वें;22वें;12वें
    Who was the first Tirthankara of Jainism?|जैन धर्म के प्रथम तीर्थंकर कौन थे?|Rishabhanatha|ऋषभनाथ|Parshvanatha;Mahavira;Neminatha|पार्श्वनाथ;महावीर;नेमिनाथ
    Who founded the Maurya dynasty?|मौर्य वंश की स्थापना किसने की?|Chandragupta Maurya|चंद्रगुप्त मौर्य|Ashoka;Bindusara;Bimbisara;Samudragupta|अशोक;बिंदुसार;बिंबिसार;समुद्रगुप्त
    Which Gupta ruler is called the 'Napoleon of India'?|किस गुप्त शासक को 'भारत का नेपोलियन' कहा जाता है?|Samudragupta|समुद्रगुप्त|Chandragupta II;Skandagupta;Kumaragupta I|चंद्रगुप्त द्वितीय;स्कंदगुप्त;कुमारगुप्त प्रथम
    On the bank of which river is Harappa located?|हड़प्पा किस नदी के किनारे स्थित है?|Ravi|रावी|Indus;Sutlej;Beas;Ghaggar|सिंधु;सतलुज;ब्यास;घग्गर
    At which Harappan site was a dockyard found?|किस हड़प्पा स्थल से गोदीवाड़ा (डॉकयार्ड) मिला है?|Lothal|लोथल|Kalibangan;Harappa;Banawali;Dholavira|कालीबंगा;हड़प्पा;बनावली;धोलावीरा
    At which site was the Great Bath found?|विशाल स्नानागार (ग्रेट बाथ) किस स्थल से मिला?|Mohenjo-daro|मोहनजोदड़ो|Harappa;Lothal;Kalibangan;Rakhigarhi|हड़प्पा;लोथल;कालीबंगा;राखीगढ़ी
    Which is the oldest Veda?|सबसे प्राचीन वेद कौन-सा है?|Rigveda|ऋग्वेद|Samaveda;Yajurveda;Atharvaveda|सामवेद;यजुर्वेद;अथर्ववेद
    The Gayatri Mantra is found in which Veda?|गायत्री मंत्र किस वेद में है?|Rigveda|ऋग्वेद|Samaveda;Yajurveda;Atharvaveda|सामवेद;यजुर्वेद;अथर्ववेद
    Kanishka belonged to which dynasty?|कनिष्क किस वंश से था?|Kushan|कुषाण|Maurya;Gupta;Shunga;Satavahana|मौर्य;गुप्त;शुंग;सातवाहन
    Which Chinese pilgrim visited India during Harshavardhana's reign?|हर्षवर्धन के शासनकाल में कौन-सा चीनी यात्री भारत आया?|Hiuen Tsang (Xuanzang)|ह्वेनसांग|Fa-Hien;I-Tsing;Megasthenes|फ़ाह्यान;इत्सिंग;मेगस्थनीज़
    Which Chinese pilgrim visited India during the reign of Chandragupta II?|चंद्रगुप्त द्वितीय के शासनकाल में कौन-सा चीनी यात्री भारत आया?|Fa-Hien|फ़ाह्यान|Hiuen Tsang;I-Tsing;Al-Biruni|ह्वेनसांग;इत्सिंग;अल-बिरूनी
    The Ajanta caves are in which present-day state?|अजंता की गुफाएँ वर्तमान में किस राज्य में हैं?|Maharashtra|महाराष्ट्र|Madhya Pradesh;Karnataka;Odisha;Gujarat|मध्य प्रदेश;कर्नाटक;ओडिशा;गुजरात`,
};

const DYNASTY_FOUNDERS = pair({
  qEn: (s) => `Who founded the ${s}?`,
  qHi: (s) => `${s} की स्थापना किसने की?`,
  rEn: (p) => `${p} founded which dynasty/kingdom?`,
  rHi: (p) => `${p} ने किस वंश/राज्य की स्थापना की?`,
  rows: `
    Slave (Mamluk) dynasty|गुलाम (मामलुक) वंश|Qutb-ud-din Aibak|कुतुबुद्दीन ऐबक
    Khilji dynasty|खिलजी वंश|Jalal-ud-din Khilji|जलालुद्दीन खिलजी
    Tughlaq dynasty|तुगलक वंश|Ghiyas-ud-din Tughlaq|गयासुद्दीन तुगलक
    Sayyid dynasty|सैयद वंश|Khizr Khan|खिज्र खाँ
    Lodi dynasty|लोदी वंश|Bahlul Lodi|बहलोल लोदी
    Mughal Empire in India|भारत में मुगल साम्राज्य|Babur|बाबर
    Sur dynasty|सूर वंश|Sher Shah Suri|शेरशाह सूरी
    Bahmani kingdom|बहमनी राज्य|Alauddin Hasan Bahman Shah|अलाउद्दीन हसन बहमन शाह
    Maratha kingdom|मराठा राज्य|Shivaji|शिवाजी`,
});

const BATTLES = pair({
  qEn: (s) => `In which year was the ${s} fought?`,
  qHi: (s) => `${s} किस वर्ष लड़ा गया?`,
  rEn: (y) => `Which battle was fought in ${y}?`,
  rHi: (y) => `${y} में कौन-सा युद्ध लड़ा गया?`,
  rows: `
    First Battle of Panipat|पानीपत का प्रथम युद्ध|1526|1526
    Second Battle of Panipat|पानीपत का द्वितीय युद्ध|1556|1556
    Third Battle of Panipat|पानीपत का तृतीय युद्ध|1761|1761
    Battle of Plassey|प्लासी का युद्ध|1757|1757
    Battle of Buxar|बक्सर का युद्ध|1764|1764
    Battle of Haldighati|हल्दीघाटी का युद्ध|1576|1576
    Battle of Talikota|तालीकोटा का युद्ध|1565|1565
    First Battle of Tarain|तराइन का प्रथम युद्ध|1191|1191
    Second Battle of Tarain|तराइन का द्वितीय युद्ध|1192|1192
    Battle of Khanwa|खानवा का युद्ध|1527|1527`,
});

const MODERN_EVENTS = pair({
  qEn: (s) => `In which year did the following take place: ${s}?`,
  qHi: (s) => `निम्नलिखित घटना किस वर्ष हुई: ${s}?`,
  rows: `
    Foundation of the Indian National Congress|भारतीय राष्ट्रीय कांग्रेस की स्थापना|1885|1885
    Partition of Bengal|बंगाल विभाजन|1905|1905
    Foundation of the All-India Muslim League|अखिल भारतीय मुस्लिम लीग की स्थापना|1906|1906
    Jallianwala Bagh massacre|जलियाँवाला बाग हत्याकांड|1919|1919
    Launch of the Non-Cooperation Movement|असहयोग आंदोलन की शुरुआत|1920|1920
    Dandi March|दांडी मार्च|1930|1930
    Quit India Movement|भारत छोड़ो आंदोलन|1942|1942
    Champaran Satyagraha|चंपारण सत्याग्रह|1917|1917
    Revolt of 1857 began|1857 के विद्रोह की शुरुआत|1857|1857
    Arrival of the Simon Commission in India|साइमन कमीशन का भारत आगमन|1928|1928
    Lucknow Pact|लखनऊ समझौता|1916|1916
    Poona Pact|पूना समझौता|1932|1932`,
});

const SLOGANS = pair({
  qEn: (s) => `Who gave the slogan '${s}'?`,
  qHi: (s) => `'${s}' का नारा किसने दिया?`,
  rows: `
    Do or Die|करो या मरो|Mahatma Gandhi|महात्मा गांधी
    Swaraj is my birthright and I shall have it|स्वराज मेरा जन्मसिद्ध अधिकार है और मैं इसे लेकर रहूँगा|Bal Gangadhar Tilak|बाल गंगाधर तिलक
    Give me blood, and I will give you freedom|तुम मुझे खून दो, मैं तुम्हें आज़ादी दूँगा|Subhas Chandra Bose|सुभाष चंद्र बोस
    Jai Jawan Jai Kisan|जय जवान जय किसान|Lal Bahadur Shastri|लाल बहादुर शास्त्री
    Dilli Chalo|दिल्ली चलो|Subhas Chandra Bose|सुभाष चंद्र बोस
    Go back to the Vedas|वेदों की ओर लौटो|Swami Dayanand Saraswati|स्वामी दयानंद सरस्वती`,
});

const NEWSPAPERS = pair({
  qEn: (s) => `Who started the newspaper/journal '${s}'?`,
  qHi: (s) => `'${s}' समाचार-पत्र/पत्रिका किसने शुरू की?`,
  rows: `
    Kesari|केसरी|Bal Gangadhar Tilak|बाल गंगाधर तिलक
    Young India|यंग इंडिया|Mahatma Gandhi|महात्मा गांधी
    Harijan|हरिजन|Mahatma Gandhi|महात्मा गांधी
    Al-Hilal|अल-हिलाल|Maulana Abul Kalam Azad|मौलाना अबुल कलाम आज़ाद
    Bengal Gazette|बंगाल गज़ट|James Augustus Hicky|जेम्स ऑगस्टस हिक्की
    Mooknayak|मूकनायक|B.R. Ambedkar|बी.आर. अंबेडकर`,
});

// ------------------------------------------------------------------ polity
const BORROWED = pair({
  qEn: (s) => `The Indian Constitution borrowed the feature '${s}' from which country?`,
  qHi: (s) => `भारतीय संविधान में '${s}' किस देश से लिया गया है?`,
  rows: `
    Fundamental Rights|मौलिक अधिकार|USA|अमेरिका
    Directive Principles of State Policy|राज्य के नीति निदेशक तत्व|Ireland|आयरलैंड
    Parliamentary system of government|संसदीय शासन प्रणाली|United Kingdom|ब्रिटेन
    Suspension of Fundamental Rights during Emergency|आपातकाल में मौलिक अधिकारों का निलंबन|Germany (Weimar)|जर्मनी (वाइमर)
    Fundamental Duties|मौलिक कर्तव्य|USSR|सोवियत संघ
    Concurrent List|समवर्ती सूची|Australia|ऑस्ट्रेलिया
    Federation with a strong Centre|सशक्त केंद्र वाला संघ|Canada|कनाडा
    Procedure for amendment of the Constitution|संविधान संशोधन की प्रक्रिया|South Africa|दक्षिण अफ्रीका
    Ideals of liberty, equality and fraternity|स्वतंत्रता, समानता और बंधुत्व के आदर्श|France|फ़्रांस
    Procedure established by law|विधि द्वारा स्थापित प्रक्रिया|Japan|जापान`,
});

const ARTICLES = pair({
  qEn: (s) => `Which Article of the Indian Constitution deals with ${s}?`,
  qHi: (s) => `भारतीय संविधान का कौन-सा अनुच्छेद ${s} से संबंधित है?`,
  rEn: (a) => `${a} of the Indian Constitution deals with:`,
  rHi: (a) => `भारतीय संविधान का ${a} किससे संबंधित है?`,
  rows: `
    equality before law|विधि के समक्ष समता|Article 14|अनुच्छेद 14
    abolition of untouchability|अस्पृश्यता का अंत|Article 17|अनुच्छेद 17
    protection of life and personal liberty|प्राण और दैहिक स्वतंत्रता का संरक्षण|Article 21|अनुच्छेद 21
    right to education|शिक्षा का अधिकार|Article 21A|अनुच्छेद 21A
    right to constitutional remedies|संवैधानिक उपचारों का अधिकार|Article 32|अनुच्छेद 32
    uniform civil code|समान नागरिक संहिता|Article 44|अनुच्छेद 44
    fundamental duties|मौलिक कर्तव्य|Article 51A|अनुच्छेद 51A
    pardoning power of the President|राष्ट्रपति की क्षमादान शक्ति|Article 72|अनुच्छेद 72
    annual financial statement (Budget)|वार्षिक वित्तीय विवरण (बजट)|Article 112|अनुच्छेद 112
    the Finance Commission|वित्त आयोग|Article 280|अनुच्छेद 280
    the Election Commission|निर्वाचन आयोग|Article 324|अनुच्छेद 324
    national emergency|राष्ट्रीय आपातकाल|Article 352|अनुच्छेद 352
    President's rule in states|राज्यों में राष्ट्रपति शासन|Article 356|अनुच्छेद 356
    financial emergency|वित्तीय आपातकाल|Article 360|अनुच्छेद 360
    amendment of the Constitution|संविधान संशोधन|Article 368|अनुच्छेद 368
    official language of the Union|संघ की राजभाषा|Article 343|अनुच्छेद 343`,
});

const POLITY_QA: FactTable = {
  kind: "qa",
  rows: `
    What is the minimum age to become a member of the Lok Sabha?|लोकसभा सदस्य बनने की न्यूनतम आयु क्या है?|25 years|25 वर्ष|21 years;30 years;35 years;18 years|21 वर्ष;30 वर्ष;35 वर्ष;18 वर्ष
    What is the minimum age to become a member of the Rajya Sabha?|राज्यसभा सदस्य बनने की न्यूनतम आयु क्या है?|30 years|30 वर्ष|25 years;35 years;21 years;40 years|25 वर्ष;35 वर्ष;21 वर्ष;40 वर्ष
    What is the minimum age to be elected President of India?|भारत का राष्ट्रपति बनने की न्यूनतम आयु क्या है?|35 years|35 वर्ष|30 years;25 years;40 years;45 years|30 वर्ष;25 वर्ष;40 वर्ष;45 वर्ष
    How many members can the President nominate to the Rajya Sabha?|राष्ट्रपति राज्यसभा में कितने सदस्य मनोनीत कर सकते हैं?|12|12|2;10;14;15|2;10;14;15
    What is the term of a Rajya Sabha member?|राज्यसभा सदस्य का कार्यकाल कितना होता है?|6 years|6 वर्ष|5 years;4 years;3 years;7 years|5 वर्ष;4 वर्ष;3 वर्ष;7 वर्ष
    Who presides over a joint sitting of both Houses of Parliament?|संसद के दोनों सदनों की संयुक्त बैठक की अध्यक्षता कौन करता है?|Speaker of the Lok Sabha|लोकसभा अध्यक्ष|President of India;Vice-President of India;Prime Minister|भारत के राष्ट्रपति;भारत के उपराष्ट्रपति;प्रधानमंत्री
    Who is the ex-officio Chairman of the Rajya Sabha?|राज्यसभा का पदेन सभापति कौन होता है?|Vice-President of India|भारत के उपराष्ट्रपति|President of India;Speaker of the Lok Sabha;Prime Minister|भारत के राष्ट्रपति;लोकसभा अध्यक्ष;प्रधानमंत्री
    At what age does a judge of the Supreme Court of India retire?|सर्वोच्च न्यायालय के न्यायाधीश किस आयु में सेवानिवृत्त होते हैं?|65 years|65 वर्ष|62 years;60 years;70 years;58 years|62 वर्ष;60 वर्ष;70 वर्ष;58 वर्ष
    At what age does a judge of a High Court retire?|उच्च न्यायालय के न्यायाधीश किस आयु में सेवानिवृत्त होते हैं?|62 years|62 वर्ष|65 years;60 years;58 years;70 years|65 वर्ष;60 वर्ष;58 वर्ष;70 वर्ष
    Who was the Chairman of the Drafting Committee of the Constituent Assembly?|संविधान सभा की प्रारूप समिति के अध्यक्ष कौन थे?|B.R. Ambedkar|बी.आर. अंबेडकर|Rajendra Prasad;Jawaharlal Nehru;Sardar Vallabhbhai Patel|राजेंद्र प्रसाद;जवाहरलाल नेहरू;सरदार वल्लभभाई पटेल
    Who was the President of the Constituent Assembly?|संविधान सभा के अध्यक्ष कौन थे?|Rajendra Prasad|राजेंद्र प्रसाद|B.R. Ambedkar;Jawaharlal Nehru;Sachchidananda Sinha|बी.आर. अंबेडकर;जवाहरलाल नेहरू;सच्चिदानंद सिन्हा
    On which date did the Constitution of India come into force?|भारत का संविधान किस तिथि को लागू हुआ?|26 January 1950|26 जनवरी 1950|26 November 1949;15 August 1947;26 January 1949|26 नवंबर 1949;15 अगस्त 1947;26 जनवरी 1949
    Which Constitutional Amendment gave constitutional status to Panchayati Raj institutions?|किस संविधान संशोधन ने पंचायती राज संस्थाओं को संवैधानिक दर्जा दिया?|73rd Amendment|73वाँ संशोधन|74th Amendment;42nd Amendment;44th Amendment;61st Amendment|74वाँ संशोधन;42वाँ संशोधन;44वाँ संशोधन;61वाँ संशोधन
    Which Constitutional Amendment lowered the voting age from 21 to 18 years?|किस संविधान संशोधन ने मतदान की आयु 21 से घटाकर 18 वर्ष की?|61st Amendment|61वाँ संशोधन|42nd Amendment;44th Amendment;73rd Amendment;52nd Amendment|42वाँ संशोधन;44वाँ संशोधन;73वाँ संशोधन;52वाँ संशोधन
    Who appoints the Governor of a state?|राज्य के राज्यपाल की नियुक्ति कौन करता है?|President of India|भारत के राष्ट्रपति|Prime Minister;Chief Minister;Chief Justice of India|प्रधानमंत्री;मुख्यमंत्री;भारत के मुख्य न्यायाधीश`,
};

// ------------------------------------------------------------------ geography
const DAMS = pair({
  qEn: (s) => `The ${s} is built on which river?`,
  qHi: (s) => `${s} किस नदी पर बना है?`,
  rows: `
    Bhakra Nangal Dam|भाखड़ा नांगल बाँध|Sutlej|सतलुज
    Hirakud Dam|हीराकुड बाँध|Mahanadi|महानदी
    Tehri Dam|टिहरी बाँध|Bhagirathi|भागीरथी
    Sardar Sarovar Dam|सरदार सरोवर बाँध|Narmada|नर्मदा
    Nagarjuna Sagar Dam|नागार्जुन सागर बाँध|Krishna|कृष्णा
    Mettur Dam|मेट्टूर बाँध|Kaveri|कावेरी
    Indira Sagar Dam|इंदिरा सागर बाँध|Narmada|नर्मदा
    Rihand Dam|रिहंद बाँध|Rihand|रिहंद
    Farakka Barrage|फरक्का बैराज|Ganga|गंगा`,
});

const PARKS = pair({
  qEn: (s) => `${s} National Park is located in which state/UT?`,
  qHi: (s) => `${s} राष्ट्रीय उद्यान किस राज्य/केंद्रशासित प्रदेश में है?`,
  rows: `
    Jim Corbett|जिम कॉर्बेट|Uttarakhand|उत्तराखंड
    Kaziranga|काज़ीरंगा|Assam|असम
    Gir|गिर|Gujarat|गुजरात
    Ranthambore|रणथंभौर|Rajasthan|राजस्थान
    Sundarbans|सुंदरबन|West Bengal|पश्चिम बंगाल
    Bandhavgarh|बांधवगढ़|Madhya Pradesh|मध्य प्रदेश
    Kanha|कान्हा|Madhya Pradesh|मध्य प्रदेश
    Periyar|पेरियार|Kerala|केरल
    Bandipur|बांदीपुर|Karnataka|कर्नाटक
    Dudhwa|दुधवा|Uttar Pradesh|उत्तर प्रदेश
    Keoladeo|केवलादेव|Rajasthan|राजस्थान
    Silent Valley|साइलेंट वैली|Kerala|केरल
    Hemis|हेमिस|Ladakh|लद्दाख
    Simlipal|सिमलीपाल|Odisha|ओडिशा
    Manas|मानस|Assam|असम
    Tadoba|ताडोबा|Maharashtra|महाराष्ट्र`,
});

const PHYSICAL_QA: FactTable = {
  kind: "qa",
  rows: `
    Which is the largest planet of the solar system?|सौरमंडल का सबसे बड़ा ग्रह कौन-सा है?|Jupiter|बृहस्पति|Saturn;Earth;Neptune;Uranus|शनि;पृथ्वी;वरुण;अरुण
    Which planet is closest to the Sun?|सूर्य के सबसे निकट कौन-सा ग्रह है?|Mercury|बुध|Venus;Mars;Earth;Jupiter|शुक्र;मंगल;पृथ्वी;बृहस्पति
    Which planet is known as the 'Red Planet'?|किस ग्रह को 'लाल ग्रह' कहा जाता है?|Mars|मंगल|Venus;Jupiter;Mercury;Saturn|शुक्र;बृहस्पति;बुध;शनि
    Which is the largest ocean in the world?|विश्व का सबसे बड़ा महासागर कौन-सा है?|Pacific Ocean|प्रशांत महासागर|Atlantic Ocean;Indian Ocean;Arctic Ocean;Southern Ocean|अटलांटिक महासागर;हिंद महासागर;आर्कटिक महासागर;दक्षिणी महासागर
    Which is the largest continent by area?|क्षेत्रफल में सबसे बड़ा महाद्वीप कौन-सा है?|Asia|एशिया|Africa;North America;Europe;Antarctica|अफ्रीका;उत्तरी अमेरिका;यूरोप;अंटार्कटिका
    Which is the smallest continent by area?|क्षेत्रफल में सबसे छोटा महाद्वीप कौन-सा है?|Australia|ऑस्ट्रेलिया|Europe;Antarctica;South America|यूरोप;अंटार्कटिका;दक्षिण अमेरिका
    Which is the largest hot desert in the world?|विश्व का सबसे बड़ा गर्म मरुस्थल कौन-सा है?|Sahara|सहारा|Thar;Kalahari;Gobi;Atacama|थार;कालाहारी;गोबी;अटाकामा
    Which is the deepest known point of the oceans?|महासागरों का सबसे गहरा ज्ञात स्थान कौन-सा है?|Mariana Trench|मेरियाना गर्त|Java Trench;Puerto Rico Trench;Tonga Trench|जावा गर्त;प्यूर्टो रिको गर्त;टोंगा गर्त
    Which layer of the atmosphere is closest to the Earth's surface?|वायुमंडल की कौन-सी परत पृथ्वी की सतह के सबसे निकट है?|Troposphere|क्षोभमंडल|Stratosphere;Mesosphere;Thermosphere;Exosphere|समतापमंडल;मध्यमंडल;तापमंडल;बहिर्मंडल
    In which layer of the atmosphere is the ozone layer mainly found?|ओज़ोन परत मुख्यतः वायुमंडल की किस परत में पाई जाती है?|Stratosphere|समतापमंडल|Troposphere;Mesosphere;Thermosphere;Exosphere|क्षोभमंडल;मध्यमंडल;तापमंडल;बहिर्मंडल
    Which imaginary line passes through 0° longitude?|कौन-सी काल्पनिक रेखा 0° देशांतर से होकर गुज़रती है?|Prime Meridian|प्रधान मध्याह्न रेखा|Equator;Tropic of Cancer;International Date Line;Tropic of Capricorn|भूमध्य रेखा;कर्क रेखा;अंतरराष्ट्रीय तिथि रेखा;मकर रेखा
    Which is the highest mountain peak in the world?|विश्व की सबसे ऊँची पर्वत चोटी कौन-सी है?|Mount Everest|माउंट एवरेस्ट|K2;Kangchenjunga;Lhotse;Makalu|के2;कंचनजंगा;ल्होत्से;मकालू
    Which is the longest river in India?|भारत की सबसे लंबी नदी कौन-सी है?|Ganga|गंगा|Godavari;Yamuna;Narmada;Krishna|गोदावरी;यमुना;नर्मदा;कृष्णा
    The Tropic of Cancer does NOT pass through which of these Indian states?|कर्क रेखा इनमें से किस भारतीय राज्य से होकर नहीं गुज़रती?|Bihar|बिहार|Gujarat;Rajasthan;Madhya Pradesh;Jharkhand|गुजरात;राजस्थान;मध्य प्रदेश;झारखंड`,
};

const CONVENTIONS = pair({
  qEn: (s) => `The ${s} is related to:`,
  qHi: (s) => `${s} किससे संबंधित है?`,
  rows: `
    Ramsar Convention|रामसर अभिसमय|Conservation of wetlands|आर्द्रभूमि का संरक्षण
    Montreal Protocol|मॉन्ट्रियल प्रोटोकॉल|Protection of the ozone layer|ओज़ोन परत का संरक्षण
    Kyoto Protocol|क्योटो प्रोटोकॉल|Reduction of greenhouse gas emissions|ग्रीनहाउस गैस उत्सर्जन में कमी
    CITES|साइट्स (CITES)|International trade in endangered species|लुप्तप्राय प्रजातियों का अंतरराष्ट्रीय व्यापार
    Basel Convention|बेसल अभिसमय|Movement of hazardous wastes|खतरनाक अपशिष्टों का स्थानांतरण
    Stockholm Convention|स्टॉकहोम अभिसमय|Persistent organic pollutants|स्थायी कार्बनिक प्रदूषक
    Convention on Biological Diversity|जैव विविधता अभिसमय|Conservation of biodiversity|जैव विविधता का संरक्षण`,
});

const ENV_QA: FactTable = {
  kind: "qa",
  rows: `
    In which year was Project Tiger launched in India?|भारत में प्रोजेक्ट टाइगर किस वर्ष शुरू हुआ?|1973|1973|1972;1980;1992;1986|1972;1980;1992;1986
    In which year was Project Elephant launched in India?|भारत में प्रोजेक्ट एलीफेंट किस वर्ष शुरू हुआ?|1992|1992|1973;1985;2001;1972|1973;1985;2001;1972
    Which gases are mainly responsible for depletion of the ozone layer?|ओज़ोन परत के क्षरण के लिए मुख्यतः कौन-सी गैसें ज़िम्मेदार हैं?|Chlorofluorocarbons (CFCs)|क्लोरोफ्लोरोकार्बन (CFC)|Nitrogen;Oxygen;Argon;Helium|नाइट्रोजन;ऑक्सीजन;आर्गन;हीलियम
    Which is the main greenhouse gas released by burning fossil fuels?|जीवाश्म ईंधन जलाने से निकलने वाली मुख्य ग्रीनहाउस गैस कौन-सी है?|Carbon dioxide|कार्बन डाइऑक्साइड|Oxygen;Nitrogen;Hydrogen;Helium|ऑक्सीजन;नाइट्रोजन;हाइड्रोजन;हीलियम
    The Chipko Movement was mainly about:|चिपको आंदोलन मुख्यतः किससे संबंधित था?|Protection of trees and forests|पेड़ों व वनों की रक्षा|Protection of rivers;Rights of factory workers;Wildlife hunting ban;Land reforms|नदियों की रक्षा;कारखाना मज़दूरों के अधिकार;वन्यजीव शिकार पर रोक;भूमि सुधार
    Which organisms occupy the first trophic level in a food chain?|खाद्य श्रृंखला के पहले पोषी स्तर पर कौन-से जीव होते हैं?|Producers (green plants)|उत्पादक (हरे पौधे)|Herbivores;Carnivores;Decomposers|शाकाहारी;मांसाहारी;अपघटक`,
};

// ------------------------------------------------------------------ economy
const ECON_ABBR = pair({
  qEn: (s) => `In banking and economy, what does '${s}' stand for?`,
  qHi: (s) => `बैंकिंग व अर्थव्यवस्था में '${s}' का पूर्ण रूप क्या है?`,
  rows: `
    CRR|CRR|Cash Reserve Ratio|कैश रिज़र्व रेशियो (नकद आरक्षित अनुपात)
    SLR|SLR|Statutory Liquidity Ratio|स्टैच्यूटरी लिक्विडिटी रेशियो (वैधानिक तरलता अनुपात)
    NEFT|NEFT|National Electronic Funds Transfer|नेशनल इलेक्ट्रॉनिक फंड्स ट्रांसफ़र
    RTGS|RTGS|Real Time Gross Settlement|रियल टाइम ग्रॉस सेटलमेंट
    IFSC|IFSC|Indian Financial System Code|इंडियन फ़ाइनेंशियल सिस्टम कोड
    UPI|UPI|Unified Payments Interface|यूनिफ़ाइड पेमेंट्स इंटरफ़ेस
    NPA|NPA|Non-Performing Asset|नॉन-परफ़ॉर्मिंग एसेट (गैर-निष्पादित परिसंपत्ति)
    KYC|KYC|Know Your Customer|नो योर कस्टमर (अपने ग्राहक को जानें)
    MICR|MICR|Magnetic Ink Character Recognition|मैग्नेटिक इंक कैरेक्टर रिकग्निशन
    GDP|GDP|Gross Domestic Product|सकल घरेलू उत्पाद
    GST|GST|Goods and Services Tax|वस्तु एवं सेवा कर
    SEBI|SEBI|Securities and Exchange Board of India|भारतीय प्रतिभूति और विनिमय बोर्ड
    NABARD|NABARD|National Bank for Agriculture and Rural Development|राष्ट्रीय कृषि और ग्रामीण विकास बैंक`,
});

const ECON_QA: FactTable = {
  kind: "qa",
  rows: `
    In which year was the Reserve Bank of India established?|भारतीय रिज़र्व बैंक की स्थापना किस वर्ष हुई?|1935|1935|1949;1947;1950;1969|1949;1947;1950;1969
    In which year was the Reserve Bank of India nationalised?|भारतीय रिज़र्व बैंक का राष्ट्रीयकरण किस वर्ष हुआ?|1949|1949|1935;1947;1969;1955|1935;1947;1969;1955
    Who issues the one-rupee note in India?|भारत में एक रुपये का नोट कौन जारी करता है?|Ministry of Finance, Government of India|वित्त मंत्रालय, भारत सरकार|Reserve Bank of India;State Bank of India;NABARD|भारतीय रिज़र्व बैंक;भारतीय स्टेट बैंक;नाबार्ड
    The rate at which the RBI lends short-term money to commercial banks is called:|जिस दर पर RBI वाणिज्यिक बैंकों को अल्पकालिक ऋण देता है, उसे क्या कहते हैं?|Repo rate|रेपो दर|Reverse repo rate;Bank rate;CRR;SLR|रिवर्स रेपो दर;बैंक दर;CRR;SLR
    From which date did GST come into force in India?|भारत में GST किस तिथि से लागू हुआ?|1 July 2017|1 जुलाई 2017|1 April 2017;1 January 2018;8 November 2016|1 अप्रैल 2017;1 जनवरी 2018;8 नवंबर 2016
    Which body replaced the Planning Commission in 2015?|2015 में योजना आयोग का स्थान किस संस्था ने लिया?|NITI Aayog|नीति आयोग|Finance Commission;National Development Council;Election Commission|वित्त आयोग;राष्ट्रीय विकास परिषद;निर्वाचन आयोग
    What was the period of India's First Five Year Plan?|भारत की प्रथम पंचवर्षीय योजना की अवधि क्या थी?|1951–56|1951–56|1947–52;1956–61;1961–66|1947–52;1956–61;1961–66
    Under which Article of the Constitution is the Union Budget (Annual Financial Statement) presented?|संविधान के किस अनुच्छेद के तहत केंद्रीय बजट (वार्षिक वित्तीय विवरण) पेश किया जाता है?|Article 112|अनुच्छेद 112|Article 110;Article 280;Article 266;Article 202|अनुच्छेद 110;अनुच्छेद 280;अनुच्छेद 266;अनुच्छेद 202
    A sustained general rise in the price level is called:|कीमतों के सामान्य स्तर में लगातार वृद्धि को क्या कहते हैं?|Inflation|मुद्रास्फीति|Deflation;Recession;Devaluation|अपस्फीति;मंदी;अवमूल्यन
    In which year were 14 major commercial banks nationalised in India?|भारत में 14 प्रमुख वाणिज्यिक बैंकों का राष्ट्रीयकरण किस वर्ष हुआ?|1969|1969|1980;1955;1949;1991|1980;1955;1949;1991`,
};

// ------------------------------------------------------------------ science
const SI_UNITS = pair({
  qEn: (s) => `What is the SI unit of ${s}?`,
  qHi: (s) => `${s} का SI मात्रक क्या है?`,
  rEn: (u) => `The ${u} is the SI unit of:`,
  rHi: (u) => `${u} किसका SI मात्रक है?`,
  rows: `
    force|बल|newton|न्यूटन
    energy|ऊर्जा|joule|जूल
    power|शक्ति|watt|वाट
    pressure|दाब|pascal|पास्कल
    electric current|विद्युत धारा|ampere|ऐम्पियर
    electrical resistance|विद्युत प्रतिरोध|ohm|ओम
    frequency|आवृत्ति|hertz|हर्ट्ज़
    electric charge|विद्युत आवेश|coulomb|कूलॉम
    potential difference|विभवांतर|volt|वोल्ट
    luminous intensity|ज्योति तीव्रता|candela|कैंडेला
    thermodynamic temperature|ऊष्मागतिक ताप|kelvin|केल्विन
    amount of substance|पदार्थ की मात्रा|mole|मोल
    magnetic flux|चुंबकीय फ्लक्स|weber|वेबर`,
});

const INSTRUMENTS = pair({
  qEn: (s) => `A ${s} is used to measure:`,
  qHi: (s) => `${s} का उपयोग किसे मापने के लिए होता है?`,
  rEn: (q) => `Which instrument is used to measure ${q}?`,
  rHi: (q) => `${q} मापने के लिए किस यंत्र का उपयोग होता है?`,
  rows: `
    barometer|बैरोमीटर|atmospheric pressure|वायुमंडलीय दाब
    hygrometer|हाइग्रोमीटर|humidity|आर्द्रता
    seismograph|सिस्मोग्राफ़|earthquake waves|भूकंपीय तरंगें
    ammeter|ऐमीटर|electric current|विद्युत धारा
    voltmeter|वोल्टमीटर|potential difference|विभवांतर
    anemometer|एनीमोमीटर|wind speed|पवन वेग
    lactometer|लैक्टोमीटर|purity of milk|दूध की शुद्धता
    sphygmomanometer|स्फिग्मोमैनोमीटर|blood pressure|रक्तचाप
    odometer|ओडोमीटर|distance travelled by a vehicle|वाहन द्वारा तय की गई दूरी`,
});

const FORMULAS = pair({
  qEn: (s) => `What is the chemical formula of ${s}?`,
  qHi: (s) => `${s} का रासायनिक सूत्र क्या है?`,
  rEn: (f) => `${f} is the chemical formula of:`,
  rHi: (f) => `${f} किसका रासायनिक सूत्र है?`,
  rows: `
    common salt|साधारण नमक|NaCl|NaCl
    baking soda|खाने का सोडा|NaHCO₃|NaHCO₃
    quicklime|बिना बुझा चूना|CaO|CaO
    slaked lime|बुझा हुआ चूना|Ca(OH)₂|Ca(OH)₂
    limestone|चूना पत्थर|CaCO₃|CaCO₃
    laughing gas|लाफ़िंग गैस|N₂O|N₂O
    ammonia|अमोनिया|NH₃|NH₃
    methane|मीथेन|CH₄|CH₄
    gypsum|जिप्सम|CaSO₄·2H₂O|CaSO₄·2H₂O
    plaster of Paris|प्लास्टर ऑफ़ पेरिस|CaSO₄·½H₂O|CaSO₄·½H₂O`,
});

const SYMBOLS = pair({
  qEn: (s) => `Which element has the chemical symbol '${s}'?`,
  qHi: (s) => `किस तत्व का रासायनिक प्रतीक '${s}' है?`,
  rEn: (e) => `What is the chemical symbol of ${e}?`,
  rHi: (e) => `${e} का रासायनिक प्रतीक क्या है?`,
  rows: `
    Na|Na|Sodium|सोडियम
    K|K|Potassium|पोटैशियम
    Fe|Fe|Iron|लोहा
    Cu|Cu|Copper|ताँबा
    Ag|Ag|Silver|चाँदी
    Au|Au|Gold|सोना
    Pb|Pb|Lead|सीसा
    Hg|Hg|Mercury|पारा
    Sn|Sn|Tin|टिन
    W|W|Tungsten|टंगस्टन`,
});

const VITAMINS = pair({
  qEn: (s) => `Deficiency of ${s} causes:`,
  qHi: (s) => `${s} की कमी से कौन-सा रोग होता है?`,
  rEn: (d) => `${d} is caused by deficiency of:`,
  rHi: (d) => `${d} किसकी कमी से होता है?`,
  rows: `
    Vitamin A|विटामिन A|Night blindness|रतौंधी
    Vitamin B1|विटामिन B1|Beriberi|बेरीबेरी
    Vitamin C|विटामिन C|Scurvy|स्कर्वी
    Vitamin D|विटामिन D|Rickets|रिकेट्स
    Vitamin B3 (niacin)|विटामिन B3 (नियासिन)|Pellagra|पेलाग्रा
    Iodine|आयोडीन|Goitre|घेंघा`,
});

const DISEASES = pair({
  qEn: (s) => `${s} is caused by a:`,
  qHi: (s) => `${s} किसके कारण होता है?`,
  rows: `
    Malaria|मलेरिया|Protozoan|प्रोटोज़ोआ
    Tuberculosis|क्षय रोग (टीबी)|Bacterium|जीवाणु
    Cholera|हैजा|Bacterium|जीवाणु
    Typhoid|टाइफ़ाइड|Bacterium|जीवाणु
    Polio|पोलियो|Virus|विषाणु
    Measles|खसरा|Virus|विषाणु
    Dengue|डेंगू|Virus|विषाणु
    Ringworm|दाद|Fungus|कवक`,
});

const BIO_QA: FactTable = {
  kind: "qa",
  rows: `
    Which is the largest gland in the human body?|मानव शरीर की सबसे बड़ी ग्रंथि कौन-सी है?|Liver|यकृत|Pancreas;Thyroid;Pituitary;Adrenal|अग्न्याशय;थायरॉइड;पीयूष;अधिवृक्क
    Which is the largest organ of the human body?|मानव शरीर का सबसे बड़ा अंग कौन-सा है?|Skin|त्वचा|Liver;Brain;Lungs;Heart|यकृत;मस्तिष्क;फेफड़े;हृदय
    Which is the smallest bone in the human body?|मानव शरीर की सबसे छोटी हड्डी कौन-सी है?|Stapes|स्टेपीज़|Femur;Radius;Malleus;Ulna|फीमर;रेडियस;मैलियस;अल्ना
    Which organ secretes insulin?|इंसुलिन किस अंग से स्रावित होता है?|Pancreas|अग्न्याशय|Liver;Kidney;Stomach;Spleen|यकृत;वृक्क;आमाशय;प्लीहा
    Which cell organelle is called the 'powerhouse of the cell'?|किस कोशिकांग को 'कोशिका का पावरहाउस' कहा जाता है?|Mitochondria|माइटोकॉन्ड्रिया|Ribosome;Golgi body;Lysosome;Nucleus|राइबोसोम;गॉल्जी काय;लाइसोसोम;केंद्रक
    What is the functional unit of the kidney?|वृक्क की कार्यात्मक इकाई क्या है?|Nephron|नेफ्रॉन|Neuron;Alveolus;Villus;Axon|न्यूरॉन;कूपिका;रसांकुर;एक्सॉन
    Which blood group is known as the universal donor?|किस रक्त समूह को सर्वदाता कहा जाता है?|O negative|O नेगेटिव|AB positive;A positive;B negative|AB पॉज़िटिव;A पॉज़िटिव;B नेगेटिव
    How many bones are there in an adult human body?|वयस्क मानव शरीर में कितनी हड्डियाँ होती हैं?|206|206|212;201;300;196|212;201;300;196
    Which gas do green plants absorb for photosynthesis?|प्रकाश संश्लेषण के लिए हरे पौधे कौन-सी गैस अवशोषित करते हैं?|Carbon dioxide|कार्बन डाइऑक्साइड|Oxygen;Nitrogen;Hydrogen;Methane|ऑक्सीजन;नाइट्रोजन;हाइड्रोजन;मीथेन
    Which pigment gives leaves their green colour?|पत्तियों को हरा रंग कौन-सा वर्णक देता है?|Chlorophyll|क्लोरोफ़िल|Haemoglobin;Melanin;Carotene;Xanthophyll|हीमोग्लोबिन;मेलेनिन;कैरोटीन;ज़ैंथोफ़िल`,
};

const PHYSICS_QA: FactTable = {
  kind: "qa",
  rows: `
    What is the approximate speed of light in vacuum?|निर्वात में प्रकाश की लगभग चाल कितनी है?|3 × 10⁸ m/s|3 × 10⁸ मी/से|3 × 10⁶ m/s;3 × 10⁵ m/s;343 m/s|3 × 10⁶ मी/से;3 × 10⁵ मी/से;343 मी/से
    Which lens is used to correct myopia (short-sightedness)?|निकट-दृष्टि दोष (मायोपिया) को ठीक करने के लिए कौन-सा लेंस उपयोग होता है?|Concave lens|अवतल लेंस|Convex lens;Cylindrical lens;Bifocal lens|उत्तल लेंस;बेलनाकार लेंस;द्विफ़ोकसी लेंस
    Which lens is used to correct hypermetropia (long-sightedness)?|दूर-दृष्टि दोष (हाइपरमेट्रोपिया) को ठीक करने के लिए कौन-सा लेंस उपयोग होता है?|Convex lens|उत्तल लेंस|Concave lens;Cylindrical lens;Plane glass|अवतल लेंस;बेलनाकार लेंस;समतल काँच
    At what temperature are the Celsius and Fahrenheit scales equal?|किस ताप पर सेल्सियस और फ़ारेनहाइट पैमाने बराबर होते हैं?|−40°|−40°|0°;100°;−273°;32°|0°;100°;−273°;32°
    Sound cannot travel through:|ध्वनि किसमें नहीं चल सकती?|Vacuum|निर्वात|Water;Steel;Air;Wood|जल;स्टील;वायु;लकड़ी
    Which law states that every action has an equal and opposite reaction?|कौन-सा नियम कहता है कि प्रत्येक क्रिया की समान और विपरीत प्रतिक्रिया होती है?|Newton's third law of motion|न्यूटन का गति का तीसरा नियम|Newton's first law of motion;Newton's second law of motion;Law of gravitation|न्यूटन का गति का पहला नियम;न्यूटन का गति का दूसरा नियम;गुरुत्वाकर्षण का नियम`,
};

// ------------------------------------------------------------------ computer
const COMPUTER_ABBR = pair({
  qEn: (s) => `In computing, what is the full form of '${s}'?`,
  qHi: (s) => `कंप्यूटर में '${s}' का पूर्ण रूप क्या है?`,
  rows: `
    CPU|CPU|Central Processing Unit|सेंट्रल प्रोसेसिंग यूनिट
    RAM|RAM|Random Access Memory|रैंडम एक्सेस मेमोरी
    ROM|ROM|Read Only Memory|रीड ओनली मेमोरी
    URL|URL|Uniform Resource Locator|यूनिफ़ॉर्म रिसोर्स लोकेटर
    HTTP|HTTP|HyperText Transfer Protocol|हाइपरटेक्स्ट ट्रांसफ़र प्रोटोकॉल
    HTML|HTML|HyperText Markup Language|हाइपरटेक्स्ट मार्कअप लैंग्वेज
    USB|USB|Universal Serial Bus|यूनिवर्सल सीरियल बस
    LAN|LAN|Local Area Network|लोकल एरिया नेटवर्क
    WWW|WWW|World Wide Web|वर्ल्ड वाइड वेब
    PDF|PDF|Portable Document Format|पोर्टेबल डॉक्यूमेंट फ़ॉर्मेट
    GUI|GUI|Graphical User Interface|ग्राफ़िकल यूज़र इंटरफ़ेस
    ALU|ALU|Arithmetic Logic Unit|अरिथमेटिक लॉजिक यूनिट
    BIOS|BIOS|Basic Input Output System|बेसिक इनपुट आउटपुट सिस्टम
    DNS|DNS|Domain Name System|डोमेन नेम सिस्टम
    IP|IP|Internet Protocol|इंटरनेट प्रोटोकॉल`,
});

const SHORTCUTS = pair({
  qEn: (s) => `In most Windows programs such as MS Word, what does the shortcut ${s} do?`,
  qHi: (s) => `MS Word जैसे अधिकांश Windows प्रोग्राम में शॉर्टकट ${s} क्या करता है?`,
  rEn: (a) => `Which keyboard shortcut is used to ${a.toLowerCase()} in MS Word?`,
  rHi: (a) => `MS Word में '${a}' के लिए कौन-सा शॉर्टकट है?`,
  rows: `
    Ctrl + C|Ctrl + C|Copy|कॉपी
    Ctrl + V|Ctrl + V|Paste|पेस्ट
    Ctrl + X|Ctrl + X|Cut|कट
    Ctrl + Z|Ctrl + Z|Undo|अनडू
    Ctrl + Y|Ctrl + Y|Redo|रीडू
    Ctrl + B|Ctrl + B|Bold|बोल्ड
    Ctrl + I|Ctrl + I|Italic|इटैलिक
    Ctrl + U|Ctrl + U|Underline|अंडरलाइन
    Ctrl + P|Ctrl + P|Print|प्रिंट
    Ctrl + S|Ctrl + S|Save|सेव
    Ctrl + A|Ctrl + A|Select all|सभी चुनें
    Ctrl + F|Ctrl + F|Find|खोजें`,
});

const COMPUTER_QA: FactTable = {
  kind: "qa",
  rows: `
    1 kilobyte (KB) is equal to:|1 किलोबाइट (KB) कितने के बराबर है?|1024 bytes|1024 बाइट|1000 bits;1024 bits;100 bytes|1000 बिट;1024 बिट;100 बाइट
    How many bits make one byte?|एक बाइट में कितने बिट होते हैं?|8|8|4;16;10;2|4;16;10;2
    Which of these is an input device?|इनमें से कौन-सा इनपुट डिवाइस है?|Keyboard|कीबोर्ड|Monitor;Printer;Speaker;Projector|मॉनिटर;प्रिंटर;स्पीकर;प्रोजेक्टर
    Which of these is an output device?|इनमें से कौन-सा आउटपुट डिवाइस है?|Printer|प्रिंटर|Keyboard;Mouse;Scanner;Microphone|कीबोर्ड;माउस;स्कैनर;माइक्रोफ़ोन
    Which memory loses its data when power is switched off?|बिजली बंद होने पर कौन-सी मेमोरी अपना डेटा खो देती है?|RAM|RAM|ROM;Hard disk;Pen drive;DVD|ROM;हार्ड डिस्क;पेन ड्राइव;DVD
    Which of these is an operating system?|इनमें से कौन-सा ऑपरेटिंग सिस्टम है?|Linux|लिनक्स|MS Excel;Google Chrome;Photoshop;MS Word|MS एक्सेल;गूगल क्रोम;फ़ोटोशॉप;MS वर्ड
    Which is known as the 'brain of the computer'?|किसे 'कंप्यूटर का मस्तिष्क' कहा जाता है?|CPU|CPU|RAM;Monitor;Hard disk;Keyboard|RAM;मॉनिटर;हार्ड डिस्क;कीबोर्ड`,
};

// ------------------------------------------------------------------ CDP / EVS
const THEORISTS = pair({
  qEn: (s) => `Which psychologist is associated with ${s}?`,
  qHi: (s) => `${s} किस मनोवैज्ञानिक से संबंधित है?`,
  rows: `
    the stages of cognitive development|संज्ञानात्मक विकास की अवस्थाएँ|Jean Piaget|जीन पियाजे
    the Zone of Proximal Development|समीपस्थ विकास का क्षेत्र (ZPD)|Lev Vygotsky|लेव वायगोत्स्की
    the stages of moral development|नैतिक विकास की अवस्थाएँ|Lawrence Kohlberg|लॉरेंस कोहलबर्ग
    the theory of multiple intelligences|बहु-बुद्धि सिद्धांत|Howard Gardner|हावर्ड गार्डनर
    the taxonomy of educational objectives|शैक्षिक उद्देश्यों का वर्गीकरण|Benjamin Bloom|बेंजामिन ब्लूम
    operant conditioning|क्रिया-प्रसूत अनुबंधन|B.F. Skinner|बी.एफ. स्किनर
    classical conditioning|शास्त्रीय अनुबंधन|Ivan Pavlov|इवान पावलव
    the trial-and-error theory of learning|प्रयास एवं त्रुटि का अधिगम सिद्धांत|Edward Thorndike|एडवर्ड थॉर्नडाइक
    the stages of psychosocial development|मनोसामाजिक विकास की अवस्थाएँ|Erik Erikson|एरिक एरिक्सन
    discovery learning|खोज अधिगम|Jerome Bruner|जेरोम ब्रूनर
    insight learning|अंतर्दृष्टि अधिगम|Wolfgang Kohler|वोल्फ़गैंग कोहलर
    social (observational) learning theory|सामाजिक (अवलोकन) अधिगम सिद्धांत|Albert Bandura|अल्बर्ट बंडूरा
    the two-factor theory of intelligence|बुद्धि का द्वि-कारक सिद्धांत|Charles Spearman|चार्ल्स स्पीयरमैन
    the triarchic theory of intelligence|बुद्धि का त्रितंत्र सिद्धांत|Robert Sternberg|रॉबर्ट स्टर्नबर्ग
    the first practical intelligence test|पहला व्यावहारिक बुद्धि परीक्षण|Alfred Binet|अल्फ्रेड बिने`,
});

const DISABILITIES = pair({
  qEn: (s) => `${s} is a learning difficulty related to:`,
  qHi: (s) => `${s} किससे संबंधित अधिगम कठिनाई है?`,
  rEn: (a) => `A learning difficulty related to ${a.toLowerCase()} is called:`,
  rHi: (a) => `${a} से संबंधित अधिगम कठिनाई को क्या कहते हैं?`,
  rows: `
    Dyslexia|डिस्लेक्सिया|Reading|पढ़ना
    Dysgraphia|डिस्ग्राफ़िया|Writing|लिखना
    Dyscalculia|डिस्कैलकुलिया|Mathematics (calculation)|गणित (गणना)
    Dyspraxia|डिस्प्रैक्सिया|Motor coordination|गामक समन्वय
    Dysphasia|डिस्फ़ेसिया|Language and speech|भाषा व वाणी`,
});

const PIAGET = pair({
  qEn: (s) => `In Piaget's theory, which stage covers ${s}?`,
  qHi: (s) => `पियाजे के सिद्धांत में ${s} किस अवस्था में आता है?`,
  rows: `
    birth to about 2 years|जन्म से लगभग 2 वर्ष|Sensorimotor stage|संवेदी-गामक अवस्था
    about 2 to 7 years|लगभग 2 से 7 वर्ष|Pre-operational stage|पूर्व-संक्रियात्मक अवस्था
    about 7 to 11 years|लगभग 7 से 11 वर्ष|Concrete operational stage|मूर्त संक्रियात्मक अवस्था
    about 11 years onwards|लगभग 11 वर्ष के बाद|Formal operational stage|औपचारिक संक्रियात्मक अवस्था`,
});

const CDP_QA: FactTable = {
  kind: "qa",
  rows: `
    The Right of Children to Free and Compulsory Education Act, 2009 covers children of which age group?|निःशुल्क एवं अनिवार्य बाल शिक्षा का अधिकार अधिनियम, 2009 किस आयु वर्ग के बच्चों के लिए है?|6 to 14 years|6 से 14 वर्ष|3 to 10 years;5 to 15 years;6 to 18 years|3 से 10 वर्ष;5 से 15 वर्ष;6 से 18 वर्ष
    What does CCE stand for in school assessment?|विद्यालय मूल्यांकन में CCE का पूर्ण रूप क्या है?|Continuous and Comprehensive Evaluation|सतत एवं व्यापक मूल्यांकन|Common and Compulsory Examination;Central Common Evaluation;Complete Course Examination|सामान्य एवं अनिवार्य परीक्षा;केंद्रीय सामान्य मूल्यांकन;संपूर्ण पाठ्यक्रम परीक्षा
    Assessment carried out during the teaching–learning process to improve learning is called:|सीखने को बेहतर बनाने के लिए शिक्षण के दौरान किया जाने वाला आकलन क्या कहलाता है?|Formative assessment|रचनात्मक आकलन|Summative assessment;Placement assessment;Norm-referenced testing|योगात्मक आकलन;स्थापन आकलन;मानक-संदर्भित परीक्षण
    Which is the main principle of inclusive education?|समावेशी शिक्षा का मुख्य सिद्धांत क्या है?|All children learn together in the same classroom|सभी बच्चे एक ही कक्षा में साथ सीखें|Separate schools for children with disabilities;Admission only on merit;Teaching only toppers|दिव्यांग बच्चों के लिए अलग विद्यालय;केवल मेरिट पर प्रवेश;केवल मेधावी छात्रों को पढ़ाना
    'Scaffolding' in learning means:|अधिगम में 'पाड़' (स्कैफ़ोल्डिंग) का अर्थ है:|Temporary support given to a learner until they can work independently|स्वतंत्र रूप से काम करने योग्य होने तक दी गई अस्थायी सहायता|Punishing wrong answers;Rote memorisation;Grouping by ability only|गलत उत्तर पर दंड;रटना;केवल योग्यता के आधार पर समूह बनाना`,
};

const EVS_QA: FactTable = {
  kind: "qa",
  rows: `
    Which of these animals is a herbivore?|इनमें से कौन-सा जानवर शाकाहारी है?|Cow|गाय|Lion;Tiger;Wolf;Eagle|शेर;बाघ;भेड़िया;चील
    Which part of the plant makes food?|पौधे का कौन-सा भाग भोजन बनाता है?|Leaf|पत्ती|Root;Stem;Flower;Seed|जड़;तना;फूल;बीज
    Which part of a plant absorbs water from the soil?|पौधे का कौन-सा भाग मिट्टी से जल अवशोषित करता है?|Root|जड़|Leaf;Flower;Fruit;Stem|पत्ती;फूल;फल;तना
    Which of these is a water-borne disease?|इनमें से कौन-सा जल-जनित रोग है?|Cholera|हैजा|Malaria;Dengue;Diabetes;Asthma|मलेरिया;डेंगू;मधुमेह;दमा
    Which nutrient is mainly needed for the growth and repair of the body?|शरीर की वृद्धि और मरम्मत के लिए मुख्यतः कौन-सा पोषक तत्व चाहिए?|Protein|प्रोटीन|Carbohydrate;Fat;Water|कार्बोहाइड्रेट;वसा;जल
    Which animal is known as the 'ship of the desert'?|किस जानवर को 'रेगिस्तान का जहाज़' कहा जाता है?|Camel|ऊँट|Horse;Donkey;Elephant;Yak|घोड़ा;गधा;हाथी;याक
    Which of these is a renewable source of energy?|इनमें से कौन-सा ऊर्जा का नवीकरणीय स्रोत है?|Solar energy|सौर ऊर्जा|Coal;Petroleum;Natural gas|कोयला;पेट्रोलियम;प्राकृतिक गैस
    Which bird is known for building hanging nests?|कौन-सा पक्षी लटकते घोंसले बनाने के लिए जाना जाता है?|Weaver bird|बया|Crow;Pigeon;Parrot;Sparrow|कौआ;कबूतर;तोता;गौरैया
    A family with parents and their children only is called:|केवल माता-पिता और उनके बच्चों वाले परिवार को क्या कहते हैं?|Nuclear family|एकल परिवार|Joint family;Extended family;Community|संयुक्त परिवार;विस्तारित परिवार;समुदाय`,
};

/** subject → topic → tables */
export const GK_TABLES: Record<string, Record<string, FactTable[]>> = {
  ga: {
    "static-gk": [NATIONAL_SYMBOLS, CURRENCIES, STATE_CAPITALS],
    "state-gk": [STATE_CAPITALS],
    organisations: [ORG_HQ],
    "books-authors": [BOOKS],
    "important-days": [DAYS],
    sports: [TROPHIES, PLAYERS],
    awards: [AWARDS],
    "art-culture": [DANCES, FESTIVALS, MONUMENTS],
  },
  history: {
    ancient: [ANCIENT_QA],
    medieval: [DYNASTY_FOUNDERS, BATTLES],
    modern: [MODERN_EVENTS],
    "freedom-struggle": [SLOGANS, NEWSPAPERS],
  },
  polity: {
    constitution: [BORROWED, POLITY_QA],
    "fundamental-rights": [ARTICLES],
    parliament: [POLITY_QA],
    executive: [POLITY_QA],
    judiciary: [POLITY_QA],
    "local-govt": [POLITY_QA],
  },
  geography: {
    indian: [DAMS, PARKS],
    physical: [PHYSICAL_QA],
    world: [WORLD_CAPITALS],
    environment: [CONVENTIONS, ENV_QA],
  },
  economy: {
    basics: [ECON_QA],
    banking: [ECON_ABBR],
    budget: [ECON_QA],
    planning: [ECON_QA],
  },
  science: {
    physics: [SI_UNITS, INSTRUMENTS, PHYSICS_QA],
    chemistry: [FORMULAS, SYMBOLS],
    biology: [VITAMINS, DISEASES, BIO_QA],
  },
  computer: {
    fundamentals: [COMPUTER_ABBR, COMPUTER_QA],
    "ms-office": [SHORTCUTS],
    internet: [COMPUTER_ABBR],
  },
  cdp: {
    development: [PIAGET, THEORISTS],
    "learning-theories": [THEORISTS],
    inclusive: [DISABILITIES, CDP_QA],
    intelligence: [THEORISTS],
    assessment: [CDP_QA],
  },
  evs: {
    family: [EVS_QA],
    "food-water": [EVS_QA],
    "plants-animals": [EVS_QA],
  },
};
