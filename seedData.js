// server/seedData.js
// 7-day University Hostel Mess Menu (28 Distinct Meals), 50 Students, Inventory, Complaints, Announcements & Ratings

const crypto = require('crypto');

function hashPassword(password, salt = crypto.randomBytes(16).toString('hex')) {
  const hash = crypto.scryptSync(password, salt, 64).toString('hex');
  return { salt, hash };
}

function generateSeedData() {
  // 1. 50 Enrolled Students in Hostel Block C & D
  const studentNames = [
    { id: 'STU001', roll: '2024CS101', name: 'Aarav Sharma', room: 'C-204', branch: 'Computer Science', year: 3 },
    { id: 'STU002', roll: '2024CS102', name: 'Priya Patel', room: 'C-205', branch: 'Computer Science', year: 3 },
    { id: 'STU003', roll: '2024EC103', name: 'Rohan Verma', room: 'C-206', branch: 'Electronics', year: 2 },
    { id: 'STU004', roll: '2024ME104', name: 'Ananya Iyer', room: 'D-102', branch: 'Mechanical', year: 2 },
    { id: 'STU005', roll: '2024EE105', name: 'Vikram Singh', room: 'C-301', branch: 'Electrical', year: 4 },
    { id: 'STU006', roll: '2024CS106', name: 'Sneha Kulkarni', room: 'D-203', branch: 'Computer Science', year: 3 },
    { id: 'STU007', roll: '2024IT107', name: 'Kabir Mehta', room: 'C-109', branch: 'Information Tech', year: 1 },
    { id: 'STU008', roll: '2024CE108', name: 'Ishita Gupta', room: 'D-304', branch: 'Civil Eng', year: 2 },
    { id: 'STU009', roll: '2024CS109', name: 'Aditya Nair', room: 'C-215', branch: 'Computer Science', year: 3 },
    { id: 'STU010', roll: '2024BT110', name: 'Divya Reddy', room: 'D-118', branch: 'Biotech', year: 4 },
    { id: 'STU011', roll: '2024EC111', name: 'Arjun Das', room: 'C-312', branch: 'Electronics', year: 2 },
    { id: 'STU012', roll: '2024ME112', name: 'Pooja Joshi', room: 'D-209', branch: 'Mechanical', year: 3 },
    { id: 'STU013', roll: '2024CS113', name: 'Manish Rao', room: 'C-220', branch: 'Computer Science', year: 1 },
    { id: 'STU014', roll: '2024EE114', name: 'Tanvi Deshmukh', room: 'D-315', branch: 'Electrical', year: 2 },
    { id: 'STU015', roll: '2024IT115', name: 'Kunal Chopra', room: 'C-114', branch: 'Information Tech', year: 4 },
    { id: 'STU016', roll: '2024CE116', name: 'Riya Sen', room: 'D-107', branch: 'Civil Eng', year: 1 },
    { id: 'STU017', roll: '2024CS117', name: 'Rahul Chawla', room: 'C-305', branch: 'Computer Science', year: 3 },
    { id: 'STU018', roll: '2024BT118', name: 'Shreya Saxena', room: 'D-211', branch: 'Biotech', year: 2 },
    { id: 'STU019', roll: '2024EC119', name: 'Nikhil Bhat', room: 'C-218', branch: 'Electronics', year: 4 },
    { id: 'STU020', roll: '2024ME120', name: 'Meera Nambiar', room: 'D-302', branch: 'Mechanical', year: 1 },
    { id: 'STU021', roll: '2024CS121', name: 'Siddharth Roy', room: 'C-122', branch: 'Computer Science', year: 2 },
    { id: 'STU022', roll: '2024EE122', name: 'Bhavna Menon', room: 'D-224', branch: 'Electrical', year: 3 },
    { id: 'STU023', roll: '2024IT123', name: 'Varun Pillai', room: 'C-310', branch: 'Information Tech', year: 2 },
    { id: 'STU024', roll: '2024CE124', name: 'Kavya Pandey', room: 'D-112', branch: 'Civil Eng', year: 4 },
    { id: 'STU025', roll: '2024CS125', name: 'Gaurav Agarwal', room: 'C-201', branch: 'Computer Science', year: 1 },
    { id: 'STU026', roll: '2024BT126', name: 'Swati Tiwari', room: 'D-318', branch: 'Biotech', year: 3 },
    { id: 'STU027', roll: '2024EC127', name: 'Harsh Vardhan', room: 'C-116', branch: 'Electronics', year: 3 },
    { id: 'STU028', roll: '2024ME128', name: 'Neelam Kaushik', room: 'D-215', branch: 'Mechanical', year: 2 },
    { id: 'STU029', roll: '2024CS129', name: 'Akash Tripathi', room: 'C-325', branch: 'Computer Science', year: 4 },
    { id: 'STU030', roll: '2024EE130', name: 'Deepika Soni', room: 'D-109', branch: 'Electrical', year: 1 },
    { id: 'STU031', roll: '2024IT131', name: 'Yash Rathore', room: 'C-211', branch: 'Information Tech', year: 3 },
    { id: 'STU032', roll: '2024CE132', name: 'Simran Gill', room: 'D-220', branch: 'Civil Eng', year: 2 },
    { id: 'STU033', roll: '2024CS133', name: 'Pranav Mishra', room: 'C-105', branch: 'Computer Science', year: 2 },
    { id: 'STU034', roll: '2024BT134', name: 'Garima Bajaj', room: 'D-308', branch: 'Biotech', year: 4 },
    { id: 'STU035', roll: '2024EC135', name: 'Tarun Goswami', room: 'C-319', branch: 'Electronics', year: 1 },
    { id: 'STU036', roll: '2024ME136', name: 'Pallavi Hegde', room: 'D-114', branch: 'Mechanical', year: 3 },
    { id: 'STU037', roll: '2024CS137', name: 'Devendra Patil', room: 'C-226', branch: 'Computer Science', year: 4 },
    { id: 'STU038', roll: '2024EE138', name: 'Komal Singhal', room: 'D-201', branch: 'Electrical', year: 2 },
    { id: 'STU039', roll: '2024IT139', name: 'Abhishek Jha', room: 'C-118', branch: 'Information Tech', year: 1 },
    { id: 'STU040', roll: '2024CE140', name: 'Natasha Bose', room: 'D-322', branch: 'Civil Eng', year: 3 },
    { id: 'STU041', roll: '2024CS141', name: 'Mohit Rawat', room: 'C-308', branch: 'Computer Science', year: 2 },
    { id: 'STU042', roll: '2024BT142', name: 'Ankita Ghosh', room: 'D-105', branch: 'Biotech', year: 1 },
    { id: 'STU043', roll: '2024EC143', name: 'Suresh Kumar', room: 'C-212', branch: 'Electronics', year: 4 },
    { id: 'STU044', roll: '2024ME144', name: 'Payal Somani', room: 'D-218', branch: 'Mechanical', year: 3 },
    { id: 'STU045', roll: '2024CS145', name: 'Rishi Kapoor', room: 'C-125', branch: 'Computer Science', year: 2 },
    { id: 'STU046', roll: '2024EE146', name: 'Vandana Vats', room: 'D-310', branch: 'Electrical', year: 4 },
    { id: 'STU047', roll: '2024IT147', name: 'Samar Singhania', room: 'C-322', branch: 'Information Tech', year: 1 },
    { id: 'STU048', roll: '2024CE148', name: 'Sunita Chauhan', room: 'D-120', branch: 'Civil Eng', year: 3 },
    { id: 'STU049', roll: '2024CS149', name: 'Karthik Krishnan', room: 'C-216', branch: 'Computer Science', year: 2 },
    { id: 'STU050', roll: '2024BT150', name: 'Pooja Shenoy', room: 'D-225', branch: 'Biotech', year: 3 }
  ];

  const students = studentNames.map((s, index) => ({
    ...s,
    walletBalance: 120 + (index % 5) * 60, // e.g. ₹120 to ₹360 accumulated rebate credits
    dietaryPreference: index % 6 === 0 ? 'Non-Veg' : index % 8 === 0 ? 'Jain' : 'Veg',
    qrCodeHash: `MESSPASS-${s.roll}-${Date.now().toString(36)}`
  }));

  // 2. 7-Day Weekly Mess Menu (28 Distinct Meals)
  // Shift times & cutoff hours (6 hours prior)
  const mealShifts = {
    breakfast: { name: 'Breakfast', time: '07:30 - 09:30', cutoffTime: '01:30', cutoffHours: 6 },
    lunch: { name: 'Lunch', time: '12:30 - 14:30', cutoffTime: '06:30', cutoffHours: 6 },
    snack: { name: 'Evening Snack', time: '17:00 - 18:00', cutoffTime: '11:00', cutoffHours: 6 },
    dinner: { name: 'Dinner', time: '19:30 - 21:30', cutoffTime: '13:30', cutoffHours: 6 }
  };

  const daysOfWeek = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];

  const weeklyMenu = [
    // --- MONDAY ---
    {
      id: 'menu-mon-bf',
      day: 'Monday',
      shift: 'breakfast',
      shiftName: 'Breakfast',
      timing: '07:30 - 09:30',
      cutoffTime: '01:30',
      mainDish: 'Kanda Poha & Boiled Eggs / Sprouts',
      description: 'Traditional Maharashtrian spiced flattened rice with peanuts, curry leaves, served with boiled eggs or sprouted moong.',
      items: ['Kanda Poha', 'Boiled Eggs / Moong Sprouts', 'Mint Coriander Chutney', 'Hot Ginger Tea', 'Fresh Milk'],
      dietaryTags: ['Veg Option', 'High Protein', 'Gluten-Free'],
      calories: 420,
      perStudentRice: 0,
      perStudentDal: 20,
      perStudentVeg: 60
    },
    {
      id: 'menu-mon-lu',
      day: 'Monday',
      shift: 'lunch',
      shiftName: 'Lunch',
      timing: '12:30 - 14:30',
      cutoffTime: '06:30',
      mainDish: 'Punjabi Rajma Masala & Jeera Rice',
      description: 'Slow-cooked red kidney beans in aromatic tomato-onion gravy, served with fluffy cumin rice, hot phulkas, and boondi raita.',
      items: ['Rajma Masala', 'Steamed Jeera Rice', 'Tawa Phulka (3 pcs)', 'Boondi Raita', 'Green Salad & Achar'],
      dietaryTags: ['Vegetarian', 'High Fiber', 'Iron Rich'],
      calories: 680,
      perStudentRice: 80,
      perStudentDal: 50,
      perStudentVeg: 70
    },
    {
      id: 'menu-mon-sn',
      day: 'Monday',
      shift: 'snack',
      shiftName: 'Evening Snack',
      timing: '17:00 - 18:00',
      cutoffTime: '11:00',
      mainDish: 'Aloo Samosa & Roasted Chana',
      description: 'Crispy golden potato-pea samosa served with tangy tamarind chutney, spicy green chutney, and masala chai.',
      items: ['Crispy Aloo Samosa (2 pcs)', 'Tamarind & Mint Chutney', 'Roasted Masala Chana', 'Cutting Masala Chai'],
      dietaryTags: ['Vegetarian'],
      calories: 320,
      perStudentRice: 0,
      perStudentDal: 0,
      perStudentVeg: 80
    },
    {
      id: 'menu-mon-di',
      day: 'Monday',
      shift: 'dinner',
      shiftName: 'Dinner',
      timing: '19:30 - 21:30',
      cutoffTime: '13:30',
      mainDish: 'Paneer Makhani / Egg Curry & Dal Tadka',
      description: 'Rich cottage cheese in buttery tomato gravy (or home-style egg curry for non-veg), yellow dal fry, fresh rotis, and warm Gulab Jamun.',
      items: ['Paneer Makhani / Egg Curry', 'Yellow Moong Dal Tadka', 'Steamed Rice', 'Butter Roti (3 pcs)', 'Warm Gulab Jamun (1 pc)'],
      dietaryTags: ['Veg & Non-Veg', 'High Protein'],
      calories: 740,
      perStudentRice: 75,
      perStudentDal: 40,
      perStudentVeg: 90
    },

    // --- TUESDAY (Highlighted for Demo: Lauki Kofta Dinner!) ---
    {
      id: 'menu-tue-bf',
      day: 'Tuesday',
      shift: 'breakfast',
      shiftName: 'Breakfast',
      timing: '07:30 - 09:30',
      cutoffTime: '01:30',
      mainDish: 'Steamed Idli & Crispy Medu Vada',
      description: 'Soft fermented rice cakes and golden lentil fritters served with hot drumstick sambar and fresh coconut chutney.',
      items: ['Steamed Idli (3 pcs)', 'Medu Vada (1 pc)', 'Drumstick Vegetable Sambar', 'Fresh Coconut Chutney', 'South Indian Filter Coffee'],
      dietaryTags: ['Vegetarian', 'Vegan', 'Fermented'],
      calories: 450,
      perStudentRice: 40,
      perStudentDal: 40,
      perStudentVeg: 50
    },
    {
      id: 'menu-tue-lu',
      day: 'Tuesday',
      shift: 'lunch',
      shiftName: 'Lunch',
      timing: '12:30 - 14:30',
      cutoffTime: '06:30',
      mainDish: 'Amritsari Chhole & Bhature / Poori',
      description: 'Spiced chickpeas simmered with whole spices, served with ballooned hot bhature or pooris, pickled green chillies, and chilled sweet lassi.',
      items: ['Amritsari Chhole', 'Hot Poori / Bhature (3 pcs)', 'Steamed Basmati Rice', 'Kachumber Salad', 'Sweet Punjabi Lassi'],
      dietaryTags: ['Vegetarian', 'High Protein'],
      calories: 760,
      perStudentRice: 70,
      perStudentDal: 55,
      perStudentVeg: 60
    },
    {
      id: 'menu-tue-sn',
      day: 'Tuesday',
      shift: 'snack',
      shiftName: 'Evening Snack',
      timing: '17:00 - 18:00',
      cutoffTime: '11:00',
      mainDish: 'Grilled Vegetable Club Sandwich',
      description: 'Triple-decker grilled sandwich filled with mint spread, cucumber, tomatoes, and spiced potatoes.',
      items: ['Grilled Vegetable Sandwich (2 pcs)', 'Tomato Ketchup', 'Spicy Mint Mayo', 'Hot Cardamom Tea'],
      dietaryTags: ['Vegetarian'],
      calories: 290,
      perStudentRice: 0,
      perStudentDal: 0,
      perStudentVeg: 70
    },
    {
      id: 'menu-tue-di',
      day: 'Tuesday',
      shift: 'dinner',
      shiftName: 'Dinner',
      timing: '19:30 - 21:30',
      cutoffTime: '13:30',
      mainDish: 'Lauki Kofta Curry & Dal Fry', // The exact dish featured in the Hackathon Demo!
      description: 'Crisp bottle gourd dumplings simmered in tangy spiced onion-tomato gravy, served with aromatic yellow dal, steamed rice, and rice kheer.',
      items: ['Lauki Kofta Curry', 'Toor Dal Fry', 'Steamed Rice', 'Tandoori Roti (3 pcs)', 'Fresh Cucumber Raita', 'Rice Kheer'],
      dietaryTags: ['Vegetarian', 'Nutrient Rich', 'Comfort Food'],
      calories: 690,
      perStudentRice: 80,
      perStudentDal: 40,
      perStudentVeg: 120
    },

    // --- WEDNESDAY ---
    {
      id: 'menu-wed-bf',
      day: 'Wednesday',
      shift: 'breakfast',
      shiftName: 'Breakfast',
      timing: '07:30 - 09:30',
      cutoffTime: '01:30',
      mainDish: 'Amritsari Aloo Paratha with White Butter',
      description: 'Golden spiced potato stuffed whole wheat flatbreads served with fresh curd, mango pickle, and spiced chai.',
      items: ['Aloo Paratha (2 pcs)', 'Fresh Dairy Curd', 'White Makhan', 'Mixed Pickle', 'Special Masala Chai'],
      dietaryTags: ['Vegetarian', 'Energy Booster'],
      calories: 520,
      perStudentRice: 0,
      perStudentDal: 0,
      perStudentVeg: 90
    },
    {
      id: 'menu-wed-lu',
      day: 'Wednesday',
      shift: 'lunch',
      shiftName: 'Lunch',
      timing: '12:30 - 14:30',
      cutoffTime: '06:30',
      mainDish: 'Rajasthani Kadhi Pakora & Khichdi / Rice',
      description: 'Tangy gram-flour and yogurt kadhi with soft fenugreek pakoras, paired with steamed rice, aloo gobi dry sabzi, and roasted papad.',
      items: ['Kadhi Pakora', 'Aloo Gobi Dry', 'Steamed Rice', 'Tawa Chapati', 'Roasted Papad & Achar'],
      dietaryTags: ['Vegetarian', 'Digestive Friendly'],
      calories: 640,
      perStudentRice: 85,
      perStudentDal: 30,
      perStudentVeg: 80
    },
    {
      id: 'menu-wed-sn',
      day: 'Wednesday',
      shift: 'snack',
      shiftName: 'Evening Snack',
      timing: '17:00 - 18:00',
      cutoffTime: '11:00',
      mainDish: 'Mumbai Pav Bhaji with Butter Pav',
      description: 'Mashed spiced mixed vegetables cooked on a flat tawa with generous butter, served with toasted pav buns and lemon wedges.',
      items: ['Spicy Bhaji', 'Butter Pav (2 pcs)', 'Chopped Onions & Coriander', 'Lemon Wedges', 'Hot Coffee'],
      dietaryTags: ['Vegetarian', 'Street Special'],
      calories: 380,
      perStudentRice: 0,
      perStudentDal: 0,
      perStudentVeg: 110
    },
    {
      id: 'menu-wed-di',
      day: 'Wednesday',
      shift: 'dinner',
      shiftName: 'Dinner',
      timing: '19:30 - 21:30',
      cutoffTime: '13:30',
      mainDish: 'Hyderabadi Chicken Biryani / Veg Dum Biryani',
      description: 'Fragrant basmati rice layered with marinated tender chicken or paneer & garden veggies, served with Mirchi Ka Salan, onion raita, and phirni.',
      items: ['Dum Biryani (Chicken/Veg)', 'Mirchi Ka Salan', 'Burani Onion Raita', 'Boiled Egg (Optional)', 'Kesar Phirni'],
      dietaryTags: ['Veg & Non-Veg', 'Chef Special', 'High Protein'],
      calories: 820,
      perStudentRice: 95,
      perStudentDal: 15,
      perStudentVeg: 85
    },

    // --- THURSDAY ---
    {
      id: 'menu-thu-bf',
      day: 'Thursday',
      shift: 'breakfast',
      shiftName: 'Breakfast',
      timing: '07:30 - 09:30',
      cutoffTime: '01:30',
      mainDish: 'Vegetable Rava Upma & Spiced Sprouts',
      description: 'Semolina roasted and tempered with mustard seeds, curry leaves, ginger, carrots, and peas. Served with coconut chutney and bananas.',
      items: ['Vegetable Upma', 'Spiced Moong Sprouts', 'Fresh Coconut Chutney', 'Ripe Banana (1 pc)', 'Hot Milk / Tea'],
      dietaryTags: ['Vegetarian', 'Low Calorie', 'High Fiber'],
      calories: 390,
      perStudentRice: 0,
      perStudentDal: 25,
      perStudentVeg: 65
    },
    {
      id: 'menu-thu-lu',
      day: 'Thursday',
      shift: 'lunch',
      shiftName: 'Lunch',
      timing: '12:30 - 14:30',
      cutoffTime: '06:30',
      mainDish: 'Kashmiri Dum Aloo & Moong Dal Tadka',
      description: 'Baby potatoes simmered in a spiced fennel-ginger yogurt sauce, served with light yellow moong dal, steamed rice, and butter rotis.',
      items: ['Kashmiri Dum Aloo', 'Moong Dal Tadka', 'Steamed Rice', 'Butter Roti (3 pcs)', 'Sweet Curd Bowl'],
      dietaryTags: ['Vegetarian'],
      calories: 670,
      perStudentRice: 80,
      perStudentDal: 40,
      perStudentVeg: 95
    },
    {
      id: 'menu-thu-sn',
      day: 'Thursday',
      shift: 'snack',
      shiftName: 'Evening Snack',
      timing: '17:00 - 18:00',
      cutoffTime: '11:00',
      mainDish: 'Crispy Corn Chaat & Poha Cutlet',
      description: 'Sweet corn tossed with butter, chaat masala, onions, and lemon, paired with crispy poha patties and green chutney.',
      items: ['Masala Butter Sweet Corn', 'Poha Cutlet (1 pc)', 'Green Chutney', 'Ginger Chai'],
      dietaryTags: ['Vegetarian', 'Gluten-Free Option'],
      calories: 270,
      perStudentRice: 0,
      perStudentDal: 0,
      perStudentVeg: 75
    },
    {
      id: 'menu-thu-di',
      day: 'Thursday',
      shift: 'dinner',
      shiftName: 'Dinner',
      timing: '19:30 - 21:30',
      cutoffTime: '13:30',
      mainDish: 'Soya Chaap Tikka Masala & Dal Palak',
      description: 'Char-grilled protein-rich soya chaap in aromatic tikka gravy, iron-rich spinach lentils, steamed rice, soft naan, and chilled fruit custard.',
      items: ['Soya Chaap Masala', 'Dal Palak', 'Jeera Rice', 'Butter Naan / Roti (2 pcs)', 'Chilled Fruit Custard'],
      dietaryTags: ['Vegetarian', 'High Protein', 'Iron Rich'],
      calories: 720,
      perStudentRice: 75,
      perStudentDal: 40,
      perStudentVeg: 100
    },

    // --- FRIDAY ---
    {
      id: 'menu-fri-bf',
      day: 'Friday',
      shift: 'breakfast',
      shiftName: 'Breakfast',
      timing: '07:30 - 09:30',
      cutoffTime: '01:30',
      mainDish: 'Onion Tomato Uttapam with Sambar',
      description: 'Thick savory rice and lentil pancakes topped with caramelized onions, tomatoes, and cilantro. Served with vegetable sambar.',
      items: ['Onion Tomato Uttapam (2 pcs)', 'Lentil Vegetable Sambar', 'Mint Peanut Chutney', 'Filter Coffee / Tea'],
      dietaryTags: ['Vegetarian', 'Gluten-Free', 'Fermented'],
      calories: 430,
      perStudentRice: 45,
      perStudentDal: 35,
      perStudentVeg: 60
    },
    {
      id: 'menu-fri-lu',
      day: 'Friday',
      shift: 'lunch',
      shiftName: 'Lunch',
      timing: '12:30 - 14:30',
      cutoffTime: '06:30',
      mainDish: 'Dal Makhani & Mixed Veg Jalfrezi',
      description: 'Overnight slow-cooked black lentils in butter and cream, mixed seasonal vegetable stir-fry, jeera rice, and tawa rotis.',
      items: ['Dal Makhani', 'Mixed Veg Jalfrezi', 'Jeera Rice', 'Tawa Roti (3 pcs)', 'Cucumber Mint Raita'],
      dietaryTags: ['Vegetarian', 'Rich & Creamy'],
      calories: 750,
      perStudentRice: 80,
      perStudentDal: 55,
      perStudentVeg: 85
    },
    {
      id: 'menu-fri-sn',
      day: 'Friday',
      shift: 'snack',
      shiftName: 'Evening Snack',
      timing: '17:00 - 18:00',
      cutoffTime: '11:00',
      mainDish: 'Vegetable Bun Maska & Sweet Biscuits',
      description: 'Warm fluffy bun slathered with rich salted butter, served alongside hot Iranian style cutting tea.',
      items: ['Bun Maska (1 pc)', 'Glucose Biscuits', 'Irani Masala Tea'],
      dietaryTags: ['Vegetarian'],
      calories: 260,
      perStudentRice: 0,
      perStudentDal: 0,
      perStudentVeg: 20
    },
    {
      id: 'menu-fri-di',
      day: 'Friday',
      shift: 'dinner',
      shiftName: 'Dinner',
      timing: '19:30 - 21:30',
      cutoffTime: '13:30',
      mainDish: 'Butter Chicken / Shahi Paneer & Garlic Naan',
      description: 'Tender chicken or cottage cheese cubes in silky tomato-cashew satin gravy, garlic naan, fragrant peas pulao, and Bengali Rasgulla.',
      items: ['Butter Chicken / Shahi Paneer', 'Panchmel Dal', 'Green Peas Pulao', 'Garlic Butter Naan', 'Spongy Rasgulla (1 pc)'],
      dietaryTags: ['Veg & Non-Veg', 'Festive Special', 'High Protein'],
      calories: 810,
      perStudentRice: 75,
      perStudentDal: 35,
      perStudentVeg: 80
    },

    // --- SATURDAY ---
    {
      id: 'menu-sat-bf',
      day: 'Saturday',
      shift: 'breakfast',
      shiftName: 'Breakfast',
      timing: '07:30 - 09:30',
      cutoffTime: '01:30',
      mainDish: 'Delhi Chana Puri with Sooji Halwa',
      description: 'Spicy black chickpeas in dry masalas served with piping hot pooris, sweet semolina halwa, and mango pickle.',
      items: ['Dry Kala Chana Masala', 'Hot Poori (3 pcs)', 'Ghee Sooji Halwa', 'Green Chilly Pickle', 'Cardamom Tea'],
      dietaryTags: ['Vegetarian', 'Weekend Special'],
      calories: 590,
      perStudentRice: 0,
      perStudentDal: 50,
      perStudentVeg: 40
    },
    {
      id: 'menu-sat-lu',
      day: 'Saturday',
      shift: 'lunch',
      shiftName: 'Lunch',
      timing: '12:30 - 14:30',
      cutoffTime: '06:30',
      mainDish: 'Paneer Bhurji & Gujarati Dal Khichdi',
      description: 'Scrambled paneer with onions, capsicum, and cumin, served with comforting yellow moong dal khichdi, papad, and fresh curd.',
      items: ['Paneer Bhurji', 'Moong Dal Khichdi', 'Tawa Phulka', 'Roasted Papad', 'Fresh Curd'],
      dietaryTags: ['Vegetarian', 'High Protein', 'Comfort Food'],
      calories: 680,
      perStudentRice: 70,
      perStudentDal: 40,
      perStudentVeg: 75
    },
    {
      id: 'menu-sat-sn',
      day: 'Saturday',
      shift: 'snack',
      shiftName: 'Evening Snack',
      timing: '17:00 - 18:00',
      cutoffTime: '11:00',
      mainDish: 'Mumbai Bhel Puri & Sev Puri',
      description: 'Puffed rice, diced potatoes, onions, sev tossed with tangy date-tamarind and spicy mint chutneys.',
      items: ['Crispy Bhel Puri Plate', 'Papdi Chaat Bites', 'Hot Masala Chai'],
      dietaryTags: ['Vegetarian', 'Vegan'],
      calories: 250,
      perStudentRice: 20,
      perStudentDal: 0,
      perStudentVeg: 50
    },
    {
      id: 'menu-sat-di',
      day: 'Saturday',
      shift: 'dinner',
      shiftName: 'Dinner',
      timing: '19:30 - 21:30',
      cutoffTime: '13:30',
      mainDish: 'Mughlai Malai Kofta & Kashmiri Pulao',
      description: 'Melt-in-mouth potato and paneer balls stuffed with dry fruits in white gravy, served with saffron jeweled rice, missi roti, and ice cream.',
      items: ['Malai Kofta', 'Yellow Dal Tadka', 'Kashmiri Jeweled Pulao', 'Missi Roti (2 pcs)', 'Vanilla Ice Cream Cup'],
      dietaryTags: ['Vegetarian', 'Royal Treat'],
      calories: 780,
      perStudentRice: 75,
      perStudentDal: 35,
      perStudentVeg: 85
    },

    // --- SUNDAY ---
    {
      id: 'menu-sun-bf',
      day: 'Sunday',
      shift: 'breakfast',
      shiftName: 'Breakfast',
      timing: '07:30 - 09:30',
      cutoffTime: '01:30',
      mainDish: 'Crispy Mysore Masala Dosa',
      description: 'Golden fermented rice and lentil crepe smeared with spicy red garlic paste, stuffed with potato masala. Served with sambar and coconut chutney.',
      items: ['Mysore Masala Dosa (1 large)', 'Potato Masala', 'Udupi Vegetable Sambar', 'Coconut & Tomato Chutneys', 'Strong Filter Coffee'],
      dietaryTags: ['Vegetarian', 'Fermented', 'Sunday Special'],
      calories: 490,
      perStudentRice: 60,
      perStudentDal: 30,
      perStudentVeg: 70
    },
    {
      id: 'menu-sun-lu',
      day: 'Sunday',
      shift: 'lunch',
      shiftName: 'Lunch',
      timing: '12:30 - 14:30',
      cutoffTime: '06:30',
      mainDish: 'Matar Mushroom / Chicken Korma & Pulao',
      description: 'Plump button mushrooms and green peas in spiced onion-tomato curry (or Mughlai chicken korma), served with fragrant jeera pulao and boondi raita.',
      items: ['Matar Mushroom / Chicken Korma', 'Dal Tadka', 'Jeera Basmati Pulao', 'Soft Phulkas (3 pcs)', 'Boondi Raita'],
      dietaryTags: ['Veg & Non-Veg', 'High Protein'],
      calories: 730,
      perStudentRice: 80,
      perStudentDal: 35,
      perStudentVeg: 90
    },
    {
      id: 'menu-sun-sn',
      day: 'Sunday',
      shift: 'snack',
      shiftName: 'Evening Snack',
      timing: '17:00 - 18:00',
      cutoffTime: '11:00',
      mainDish: 'Vegetable Spring Rolls & Samosa Chaat',
      description: 'Golden crispy rolls stuffed with shredded veggies, served with schezwan sauce, sweet chutney, and hot tea.',
      items: ['Crispy Spring Rolls (2 pcs)', 'Schezwan Dip', 'Crushed Samosa Chaat', 'Ginger Tea'],
      dietaryTags: ['Vegetarian'],
      calories: 340,
      perStudentRice: 0,
      perStudentDal: 0,
      perStudentVeg: 90
    },
    {
      id: 'menu-sun-di',
      day: 'Sunday',
      shift: 'dinner',
      shiftName: 'Dinner',
      timing: '19:30 - 21:30',
      cutoffTime: '13:30',
      mainDish: 'Grand Sunday Feast (Determined by Student Poll)',
      description: 'The weekly student-polled feast! Winning dish from the interactive Mess Committee vote.',
      items: ['Current Leader: Hyderabadi Dum Biryani', 'Mirchi Ka Salan', 'Burani Raita', 'Rumali Roti', 'Shahi Tukda with Rabdi'],
      dietaryTags: ['Student Choice', 'Special Banquet'],
      calories: 840,
      perStudentRice: 90,
      perStudentDal: 20,
      perStudentVeg: 90
    }
  ];

  // 3. 14 Days Historical Food Waste Logs (Before and After MessMeter implementation)
  // Let's create realistic trends:
  // Days 1-7: Before MessMeter (blind 100% cooking) -> 28kg to 48kg waste daily, financial waste ₹1,200 to ₹2,500/day
  // Days 8-14: With MessMeter advance opt-outs -> 7kg to 14kg waste daily, 70% waste reduction!
  const foodWasteLogs = [];
  const baseDate = new Date('2026-11-03'); // 14 days ago up to Nov 17

  const mealTypes = ['breakfast', 'lunch', 'snack', 'dinner'];
  const shiftsDisplay = { breakfast: 'Breakfast', lunch: 'Lunch', snack: 'Evening Snack', dinner: 'Dinner' };

  for (let i = 0; i < 14; i++) {
    const curDate = new Date(baseDate);
    curDate.setDate(curDate.getDate() + i);
    const dateStr = curDate.toISOString().split('T')[0];
    const isMessMeterActive = i >= 7; // Second week has MessMeter active!

    mealTypes.forEach(shift => {
      // Unserved vs plate waste
      let riceWaste, dalWaste, sabziWaste, rotiWaste, plateWaste, totalKg, unservedSurplus;

      if (!isMessMeterActive) {
        // High waste because cooked for 100% headcount blindly (e.g. 50 students cooked, only 32 showed up!)
        riceWaste = +(shift === 'breakfast' || shift === 'snack' ? (Math.random() * 2 + 1) : (Math.random() * 6 + 5)).toFixed(1);
        dalWaste = +(shift === 'snack' ? 0 : (Math.random() * 4 + 3)).toFixed(1);
        sabziWaste = +(Math.random() * 4 + 2.5).toFixed(1);
        rotiWaste = +(shift === 'breakfast' || shift === 'snack' ? (Math.random() * 1.5) : (Math.random() * 3 + 2)).toFixed(1);
        plateWaste = +(Math.random() * 3 + 1.5).toFixed(1);
        unservedSurplus = +(riceWaste + dalWaste + sabziWaste + rotiWaste).toFixed(1);
        totalKg = +(unservedSurplus + plateWaste).toFixed(1);
      } else {
        // MessMeter active: advance opt-outs enabled, cooked for exact predicted count
        riceWaste = +(shift === 'breakfast' || shift === 'snack' ? (Math.random() * 0.5) : (Math.random() * 1.5 + 0.5)).toFixed(1);
        dalWaste = +(shift === 'snack' ? 0 : (Math.random() * 1.2 + 0.3)).toFixed(1);
        sabziWaste = +(Math.random() * 1.2 + 0.5).toFixed(1);
        rotiWaste = +(shift === 'breakfast' || shift === 'snack' ? 0.3 : (Math.random() * 0.8 + 0.2)).toFixed(1);
        plateWaste = +(Math.random() * 1.2 + 0.6).toFixed(1);
        unservedSurplus = +(riceWaste + dalWaste + sabziWaste + rotiWaste).toFixed(1);
        totalKg = +(unservedSurplus + plateWaste).toFixed(1);
      }

      const costLostRupees = Math.round(totalKg * 65); // approx ₹65 per kg cooked food cost
      const costSavedRupees = isMessMeterActive ? Math.round((Math.random() * 4 + 6) * 65) : 0;

      foodWasteLogs.push({
        id: `fwl-${dateStr}-${shift}`,
        date: dateStr,
        shift: shift,
        shiftName: shiftsDisplay[shift],
        totalWasteKg: totalKg,
        unservedSurplusKg: unservedSurplus,
        plateWasteKg: plateWaste,
        breakdown: {
          riceKg: riceWaste,
          dalKg: dalWaste,
          sabziKg: sabziWaste,
          rotiKg: rotiWaste,
          otherKg: plateWaste
        },
        costLostRupees: costLostRupees,
        costSavedRupees: costSavedRupees,
        predictedAttendance: isMessMeterActive ? Math.floor(Math.random() * 8 + 36) : 50,
        actualAttendance: Math.floor(Math.random() * 6 + 34),
        supervisor: 'Rajesh K. (Chief Mess Officer)',
        notes: isMessMeterActive
          ? 'Quantities strictly adjusted to advance opt-out headcount. Minimal surplus.'
          : 'Cooked for 100% headcount. Heavy drop in attendance caused large unserved surplus.',
        ngoBeaconTriggered: unservedSurplus > 15
      });
    });
  }

  // 4. Initial Opt-Out Records (Simulated for current week)
  const initialOptOuts = [
    {
      id: 'opt-001',
      studentId: 'STU001',
      studentName: 'Aarav Sharma',
      roll: '2024CS101',
      day: 'Monday',
      shift: 'dinner',
      reason: 'Dining out with project team',
      timestamp: '2026-11-16T11:20:00Z',
      rebateCredited: 30,
      status: 'active'
    },
    {
      id: 'opt-002',
      studentId: 'STU003',
      studentName: 'Rohan Verma',
      roll: '2024EC103',
      day: 'Monday',
      shift: 'dinner',
      reason: 'Lab experiment until 9 PM',
      timestamp: '2026-11-16T12:00:00Z',
      rebateCredited: 30,
      status: 'active'
    },
    {
      id: 'opt-003',
      studentId: 'STU007',
      studentName: 'Kabir Mehta',
      roll: '2024IT107',
      day: 'Tuesday',
      shift: 'lunch',
      reason: 'Classes in South Campus',
      timestamp: '2026-11-17T05:45:00Z',
      rebateCredited: 30,
      status: 'active'
    }
  ];

  // 5. 50+ Historical Dish Ratings & Feedback
  const sampleDishes = [
    'Amritsari Chhole & Bhature',
    'Punjabi Rajma Masala & Jeera Rice',
    'Mysore Masala Dosa',
    'Lauki Kofta Curry',
    'Dal Makhani & Mixed Veg Jalfrezi',
    'Hyderabadi Chicken Biryani',
    'Kanda Poha & Sprouts',
    'Amritsari Aloo Paratha',
    'Kadhi Pakora',
    'Soya Chaap Masala',
    'Steamed Idli & Medu Vada'
  ];

  const feedbackComments = [
    { stars: 5, tag: 'Delicious', text: 'Exceptionally well cooked today! Spices were balanced and the texture was spot on.' },
    { stars: 5, tag: 'Fresh & Hot', text: 'Served steaming hot at the counter. Truly great quality meal.' },
    { stars: 4, tag: 'Good Taste', text: 'Good flavor and hearty portion. A bit more salad would be great.' },
    { stars: 4, tag: 'High Protein', text: 'Appreciate the generous protein portions today. Clean preparation.' },
    { stars: 3, tag: 'Average', text: 'Decent, but rice was slightly dry towards the end of the shift.' },
    { stars: 2, tag: 'Too Oily', text: 'A bit overly greasy gravy today. Please cut down on the excess oil/butter.' },
    { stars: 1, tag: 'Under-cooked', text: 'Lauki koftas were too tough in the center and gravy was bland.' },
    { stars: 2, tag: 'Too Salty', text: 'Salt was on the higher side in dal tadka. Could barely finish.' },
    { stars: 5, tag: 'Chef Special', text: 'Biryani was top tier! Felt like home cooked.' }
  ];

  const dishRatings = [];
  let ratingCounter = 1;
  sampleDishes.forEach(dish => {
    // Each dish gets 4-6 reviews
    const count = Math.floor(Math.random() * 3) + 4;
    for (let c = 0; c < count; c++) {
      const student = students[Math.floor(Math.random() * students.length)];
      // Lauki Kofta Curry has more mixed ratings to illustrate the demo's context!
      let sampleReview;
      if (dish === 'Lauki Kofta Curry') {
        sampleReview = feedbackComments.find(f => f.stars <= 3) || feedbackComments[4];
      } else if (dish.includes('Biryani') || dish.includes('Dosa') || dish.includes('Chhole')) {
        sampleReview = feedbackComments.find(f => f.stars >= 4) || feedbackComments[0];
      } else {
        sampleReview = feedbackComments[Math.floor(Math.random() * feedbackComments.length)];
      }

      dishRatings.push({
        id: `rat-${ratingCounter++}`,
        dishName: dish,
        shift: dish.includes('Poha') || dish.includes('Idli') || dish.includes('Paratha') || dish.includes('Dosa') ? 'breakfast'
          : dish.includes('Rajma') || dish.includes('Chhole') || dish.includes('Kadhi') || dish.includes('Dal Makhani') ? 'lunch'
          : 'dinner',
        studentId: student.id,
        studentName: student.name,
        roll: student.roll,
        stars: sampleReview.stars,
        qualityBreakdown: {
          taste: sampleReview.stars,
          hygiene: Math.min(5, Math.max(3, sampleReview.stars + (c % 2))),
          temperature: Math.min(5, Math.max(2, sampleReview.stars)),
          portion: Math.min(5, Math.max(3, sampleReview.stars))
        },
        tag: sampleReview.tag,
        comment: sampleReview.text,
        date: '2026-11-' + String(10 + (ratingCounter % 7)).padStart(2, '0'),
        isSample: true
      });
    }
  });

  // 6. Interactive Sunday Menu Poll
  const activePoll = {
    id: 'poll-sun-dinner-w47',
    title: 'Sunday Grand Banquet Special - Student Choice Poll',
    description: 'Vote for what the hostel mess should prepare for the Sunday Special Dinner!',
    closesAt: 'Friday 23:59',
    totalVotes: 42,
    options: [
      {
        id: 'opt-biryani',
        dishName: 'Hyderabadi Dum Biryani Feast (Veg / Chicken)',
        side: 'Served with Mirchi Ka Salan, Burani Raita & Shahi Tukda',
        votes: 24,
        image: '🍛',
        tags: ['Crowd Favorite', 'High Protein']
      },
      {
        id: 'opt-paneer',
        dishName: 'Paneer Butter Masala & Butter Naan Deluxe',
        side: 'Served with Dal Makhani, Jeera Pulao & Kesar Rasmalai',
        votes: 12,
        image: '🫓',
        tags: ['Creamy Delight', 'North Indian']
      },
      {
        id: 'opt-dalbaati',
        dishName: 'Rajasthani Dal Baati Churma Special',
        side: 'Served with Gatte Ki Sabzi, Garlic Chutney & Malpua',
        votes: 6,
        image: '🍲',
        tags: ['Traditional Feast', 'Authentic']
      }
    ],
    votedStudentIds: ['STU001', 'STU002', 'STU003', 'STU004', 'STU005', 'STU006', 'STU007']
  };

  // 7. Verified Food Rescue NGOs for Beacon Dispatch
  const ngoDirectory = [
    {
      id: 'ngo-feeding-india',
      name: 'Feeding India by Zomato',
      contact: '+91 98100 12345',
      spoc: 'Anil Deshmukh (Zonal Coordinator)',
      avgPickupTime: '30 mins',
      vehicleType: 'Insulated Refrigerated Van',
      servingAreas: ['Hostel Cluster B', 'North Slums', 'Shelter Homes'],
      rating: 4.9,
      totalMealsRescued: 3450
    },
    {
      id: 'ngo-robin-hood',
      name: 'Robin Hood Army - University Chapter',
      contact: '+91 98200 67890',
      spoc: 'Pooja Kulkarni (Student Chapter Lead)',
      avgPickupTime: '20 mins',
      vehicleType: 'Volunteer EV Fleet & Bike Couriers',
      servingAreas: ['Railway Station Shelter', 'Night School', 'Community Kitchen'],
      rating: 4.95,
      totalMealsRescued: 4120
    },
    {
      id: 'ngo-no-food-waste',
      name: 'No Food Waste Foundation',
      contact: '+91 98400 54321',
      spoc: 'S. Ramanathan (Operations Manager)',
      avgPickupTime: '40 mins',
      vehicleType: 'Food Recovery Truck with Temp Sensors',
      servingAreas: ['Elderly Care Home', 'Orphanage Trust', 'Underbridge Community'],
      rating: 4.85,
      totalMealsRescued: 2980
    }
  ];

  // 8. Active Beacon Dispatches
  const beaconDispatches = [
    {
      id: 'bcn-20261115-01',
      date: '2026-11-15',
      shift: 'dinner',
      surplusKg: 18.2,
      dishes: ['Shahi Paneer (8kg)', 'Jeera Rice (6.5kg)', 'Dal Fry (3.7kg)'],
      ngoId: 'ngo-robin-hood',
      ngoName: 'Robin Hood Army - University Chapter',
      status: 'DELIVERED',
      temperatureC: 66.5,
      foodSafetyCertified: true,
      reportedBy: 'Rajesh K. (Chief Mess Officer)',
      notes: 'Collected within 22 minutes. Distributed to 45 children at City Night Shelter.'
    }
  ];

  // 9. Standard Institutional Cooking Coefficients (Per Student)
  const cookingCoefficients = {
    riceGramsPerStudent: 80,
    dalGramsPerStudent: 40,
    vegGramsPerStudent: 120,
    attaFlourGramsPerStudent: 70, // ~2.5 rotis
    oilMlPerStudent: 15,
    spicesGramsPerStudent: 10,
    safetyMarginFactor: 1.05, // 5% kitchen safety buffer
    costPerSkippedMeal: 30, // Rebate credited to student
    averageCookedMealCost: 65, // ₹ saved per unserved student portion
    carbonFootprintPerKgFood: 2.5, // kg CO2e per kg food waste avoided
    waterConservedPerKgFood: 1500 // Liters water footprint saved per kg food saved
  };

  // 10. Enrich weeklyMenu with local food images & availability flag
  const shiftImageMap = {
    breakfast: '/images/breakfast.jpg',
    lunch: '/images/lunch.jpg',
    snack: '/images/snacks.jpg',
    dinner: '/images/dinner.jpg'
  };
  const enrichedMenu = weeklyMenu.map(meal => ({
    ...meal,
    image: meal.image || shiftImageMap[meal.shift] || '/images/hero-thali.jpg',
    available: meal.available !== false,
    updatedAt: '2026-11-17T08:00:00Z'
  }));

  // 11. Admin Accounts (Salted scrypt hashes; plaintext password never stored or returned)
  const adminPwd = hashPassword(process.env.MESSMETER_ADMIN_PASSWORD || 'messmeter2026');
  const admins = [
    {
      id: 'ADM001',
      username: 'admin',
      email: 'admin@messmeter.edu',
      name: 'Rajesh Kulkarni',
      role: 'Chief Mess Administrator',
      passwordSalt: adminPwd.salt,
      passwordHash: adminPwd.hash
    }
  ];

  // 12. Food Inventory Management (Sample Demonstration Stock)
  const inventory = [
    { id: 'inv-rice', name: 'Basmati Rice', category: 'Grains & Cereals', quantity: 180, unit: 'kg', minThreshold: 50, costPerUnit: 70, supplier: 'AgroFresh Wholesale', lastUpdated: '2026-11-17T06:30:00Z', isSample: true },
    { id: 'inv-dal', name: 'Toor & Moong Dal', category: 'Pulses & Lentils', quantity: 95, unit: 'kg', minThreshold: 30, costPerUnit: 110, supplier: 'AgroFresh Wholesale', lastUpdated: '2026-11-17T06:30:00Z', isSample: true },
    { id: 'inv-atta', name: 'Whole Wheat Atta', category: 'Grains & Cereals', quantity: 140, unit: 'kg', minThreshold: 40, costPerUnit: 42, supplier: 'Annapurna Mills', lastUpdated: '2026-11-17T06:30:00Z', isSample: true },
    { id: 'inv-veg', name: 'Fresh Seasonal Vegetables', category: 'Produce', quantity: 28, unit: 'kg', minThreshold: 40, costPerUnit: 50, supplier: 'GreenFarm Mandi', lastUpdated: '2026-11-17T07:00:00Z', isSample: true },
    { id: 'inv-oil', name: 'Refined Sunflower Oil', category: 'Oils & Fats', quantity: 42, unit: 'L', minThreshold: 25, costPerUnit: 140, supplier: 'PureDrop Foods', lastUpdated: '2026-11-16T18:00:00Z', isSample: true },
    { id: 'inv-paneer', name: 'Fresh Cottage Cheese (Paneer)', category: 'Dairy', quantity: 11, unit: 'kg', minThreshold: 15, costPerUnit: 360, supplier: 'Amul Hostel Supply', lastUpdated: '2026-11-17T07:00:00Z', isSample: true },
    { id: 'inv-spices', name: 'Whole Spices & Masala Blend', category: 'Spices', quantity: 18, unit: 'kg', minThreshold: 10, costPerUnit: 220, supplier: 'SpiceRoute Co.', lastUpdated: '2026-11-15T12:00:00Z', isSample: true },
    { id: 'inv-milk', name: 'Toned Fresh Milk', category: 'Dairy', quantity: 65, unit: 'L', minThreshold: 30, costPerUnit: 58, supplier: 'Amul Hostel Supply', lastUpdated: '2026-11-17T06:00:00Z', isSample: true },
    { id: 'inv-onions', name: 'Onions & Potatoes', category: 'Produce', quantity: 110, unit: 'kg', minThreshold: 35, costPerUnit: 32, supplier: 'GreenFarm Mandi', lastUpdated: '2026-11-16T16:00:00Z', isSample: true },
    { id: 'inv-curd', name: 'Fresh Dairy Curd', category: 'Dairy', quantity: 12, unit: 'kg', minThreshold: 15, costPerUnit: 75, supplier: 'Amul Hostel Supply', lastUpdated: '2026-11-17T07:00:00Z', isSample: true },
    { id: 'inv-tea', name: 'Assam Tea & Filter Coffee', category: 'Beverages', quantity: 8, unit: 'kg', minThreshold: 5, costPerUnit: 320, supplier: 'Deccan Brews', lastUpdated: '2026-11-14T10:00:00Z', isSample: true },
    { id: 'inv-sugar', name: 'Sugar & Organic Jaggery', category: 'Pantry', quantity: 45, unit: 'kg', minThreshold: 15, costPerUnit: 46, supplier: 'AgroFresh Wholesale', lastUpdated: '2026-11-15T14:00:00Z', isSample: true }
  ];

  const inventoryUsageLogs = [
    { id: 'iul-1', ingredientId: 'inv-rice', ingredientName: 'Basmati Rice', type: 'usage', delta: -3.8, unit: 'kg', shift: 'lunch', reason: 'Tuesday Lunch scaled prep (49 diners)', recordedBy: 'Rajesh K.', timestamp: '2026-11-17T10:30:00Z', isSample: true },
    { id: 'iul-2', ingredientId: 'inv-dal', ingredientName: 'Toor & Moong Dal', type: 'usage', delta: -2.8, unit: 'kg', shift: 'lunch', reason: 'Amritsari Chhole & Dal batch', recordedBy: 'Rajesh K.', timestamp: '2026-11-17T10:30:00Z', isSample: true },
    { id: 'iul-3', ingredientId: 'inv-milk', ingredientName: 'Toned Fresh Milk', type: 'restock', delta: 40, unit: 'L', shift: 'breakfast', reason: 'Morning dairy van delivery', recordedBy: 'Rajesh K.', timestamp: '2026-11-17T06:00:00Z', isSample: true },
    { id: 'iul-4', ingredientId: 'inv-veg', ingredientName: 'Fresh Seasonal Vegetables', type: 'usage', delta: -6.2, unit: 'kg', shift: 'lunch', reason: 'Salad & sabji preparation', recordedBy: 'Rajesh K.', timestamp: '2026-11-17T09:15:00Z', isSample: true }
  ];

  // 13. Student Complaints & Resolution Queue (Sample Data)
  const complaints = [
    {
      id: 'cmp-101',
      studentId: 'STU001',
      studentName: 'Aarav Sharma',
      roll: '2024CS101',
      room: 'C-204',
      category: 'Food Quality',
      priority: 'High',
      shift: 'dinner',
      subject: 'Excess oil in dinner gravy and lukewarm rotis',
      description: 'Yesterday night the paneer gravy had a noticeable layer of oil and rotis served after 8:45 PM were cold.',
      status: 'In Progress',
      adminResolution: 'Kitchen staff instructed to skim excess butter and keep hot-case warmers at 70°C through 9:30 PM.',
      resolvedBy: 'Rajesh Kulkarni',
      createdAt: '2026-11-16T21:15:00Z',
      updatedAt: '2026-11-17T09:00:00Z',
      isSample: true
    },
    {
      id: 'cmp-102',
      studentId: 'STU004',
      studentName: 'Ananya Iyer',
      roll: '2024ME104',
      room: 'D-102',
      category: 'Hygiene',
      priority: 'High',
      shift: 'lunch',
      subject: 'Water cooler area near tray return needs frequent mopping',
      description: 'During peak lunch rush (1:00–1:45 PM), spilled water near the plate-wash counter makes the floor slippery.',
      status: 'Pending',
      adminResolution: '',
      resolvedBy: '',
      createdAt: '2026-11-17T08:40:00Z',
      updatedAt: '2026-11-17T08:40:00Z',
      isSample: true
    },
    {
      id: 'cmp-103',
      studentId: 'STU007',
      studentName: 'Kabir Mehta',
      roll: '2024IT107',
      room: 'C-109',
      category: 'Food Quantity',
      priority: 'Medium',
      shift: 'snack',
      subject: 'Evening snacks samosas ran out before 5:40 PM',
      description: 'Students returning from 5 PM labs could not get samosas because batch finished early.',
      status: 'Resolved',
      adminResolution: 'Added 5% safety buffer specifically to Evening Snack batch count and reserved 25 portions for 5:30 PM late lab batch.',
      resolvedBy: 'Rajesh Kulkarni',
      createdAt: '2026-11-15T17:50:00Z',
      updatedAt: '2026-11-16T11:20:00Z',
      isSample: true
    },
    {
      id: 'cmp-104',
      studentId: 'STU002',
      studentName: 'Priya Patel',
      roll: '2024CS102',
      room: 'C-205',
      category: 'Menu Issues',
      priority: 'Low',
      shift: 'dinner',
      subject: 'Request healthier alternative to Lauki Kofta on Tuesday',
      description: 'Many students skip Tuesday dinner because of deep-fried Lauki Kofta. A lighter paneer or palak dish could boost attendance.',
      status: 'Pending',
      adminResolution: '',
      resolvedBy: '',
      createdAt: '2026-11-16T14:10:00Z',
      updatedAt: '2026-11-16T14:10:00Z',
      isSample: true
    },
    {
      id: 'cmp-105',
      studentId: 'STU010',
      studentName: 'Divya Reddy',
      roll: '2024BT110',
      room: 'D-118',
      category: 'Other',
      priority: 'Medium',
      shift: 'breakfast',
      subject: 'Jain counter signage not clearly visible',
      description: 'Please place a clear green signboard at Counter 3 for Jain/No-Onion-Garlic breakfast options.',
      status: 'Resolved',
      adminResolution: 'Dedicated acrylic signage installed at Counter 3 for all shifts.',
      resolvedBy: 'Rajesh Kulkarni',
      createdAt: '2026-11-14T09:10:00Z',
      updatedAt: '2026-11-14T16:30:00Z',
      isSample: true
    }
  ];

  // 14. Notifications & Announcements
  const announcements = [
    {
      id: 'ann-1',
      title: 'Tuesday Dinner 6-Hour Cutoff Reminder',
      message: 'Tonight’s dinner is Lauki Kofta Curry & Dal Fry (19:30). Skip before 13:30 to claim your ₹30 MessMeter rebate and prevent food waste.',
      type: 'info',
      targetAudience: 'students',
      createdBy: 'Mess Committee',
      createdAt: '2026-11-17T08:00:00Z',
      pinned: true,
      isSample: true
    },
    {
      id: 'ann-2',
      title: 'Sunday Grand Banquet Poll Closing Friday',
      message: 'Hyderabadi Dum Biryani is currently leading! Cast your vote in the Weekly Menu tab before Friday 23:59.',
      type: 'special',
      targetAudience: 'all',
      createdBy: 'Student Mess Council',
      createdAt: '2026-11-16T18:30:00Z',
      pinned: false,
      isSample: true
    },
    {
      id: 'ann-3',
      title: 'Kitchen Hygiene & FSSAI Internal Audit: 98.2%',
      message: 'Hostel Mess Block C & D scored 98.2% in weekly temperature and cold-storage compliance. Thank you for helping keep plate waste under 1.2 kg/shift!',
      type: 'success',
      targetAudience: 'all',
      createdBy: 'Chief Mess Administrator',
      createdAt: '2026-11-15T12:00:00Z',
      pinned: false,
      isSample: true
    }
  ];

  return {
    students,
    admins,
    weeklyMenu: enrichedMenu,
    mealShifts,
    foodWasteLogs,
    optOuts: initialOptOuts,
    dishRatings,
    activePoll,
    ngoDirectory,
    beaconDispatches,
    inventory,
    inventoryUsageLogs,
    complaints,
    announcements,
    cookingCoefficients,
    simulationState: {
      simulatedDay: 'Tuesday',
      simulatedTime: '12:00', // Default: Tuesday 12:00 PM (Lauki Kofta dinner demo time!)
      totalEnrolledStudents: 50
    }
  };
}

module.exports = { generateSeedData, hashPassword };
