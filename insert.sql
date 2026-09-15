SET SQLBLANKLINES ON
SET DEFINE OFF
-- 1. LOCATION
INSERT INTO LOCATION (LOCATION_ID, DISTRICT, AREA)
VALUES (1205, 'Dhaka', 'Mirpur-10, Dhaka');
INSERT INTO LOCATION (LOCATION_ID, DISTRICT, AREA)
VALUES (2387, 'Chattogram', 'Panchlaish, Chattogram');
INSERT INTO LOCATION (LOCATION_ID, DISTRICT, AREA)
VALUES (3412, 'Rajshahi', 'Boalia, Rajshahi');
INSERT INTO LOCATION (LOCATION_ID, DISTRICT, AREA)
VALUES (4679, 'Khulna', 'Sonadanga, Khulna');
INSERT INTO LOCATION (LOCATION_ID, DISTRICT, AREA)
VALUES (5823, 'Sylhet', 'Amberkhana, Sylhet');
-- 2. APP_USER
INSERT INTO APP_USER (USER_ID, NAME, EMAIL, PASSWORD, PHONE)
VALUES (1047, 'Rahim Ahmed', 'rahim.ahmed@gmail.com', 'R@7kP2#vL', '01711004567');
INSERT INTO APP_USER (USER_ID, NAME, EMAIL, PASSWORD, PHONE)
VALUES (2183, 'Nusrat Jahan', 'nusrat.jahan@gmail.com', 'M4!zT8@qW', '01812007891');
INSERT INTO APP_USER (USER_ID, NAME, EMAIL, PASSWORD, PHONE)
VALUES (3276, 'Karim Hasan', 'karim.hasan@gmail.com', 'X9#pL3$vR', '01913002345');
INSERT INTO APP_USER (USER_ID, NAME, EMAIL, PASSWORD, PHONE)
VALUES (4391, 'Moumita Akter', 'moumita.akter@gmail.com', 'Q6@wY2!kF', '01614005678');
INSERT INTO APP_USER (USER_ID, NAME, EMAIL, PASSWORD, PHONE)
VALUES (5642, 'Sadia Rahman', 'sadia.rahman@gmail.com', 'H3$vN7#cT', '01515008912');
INSERT INTO APP_USER
(USER_ID, NAME, EMAIL, PASSWORD, PHONE)
VALUES
(6718, 'Dr. Tanvir Hossain', 'tanvir.hossain@gmail.com',
 'T@8mK4#pL', '01731004567');
INSERT INTO APP_USER
(USER_ID, NAME, EMAIL, PASSWORD, PHONE)
VALUES
(7842, 'Sabrina Islam', 'sabrina.islam@gmail.com',
 'S#5qR9@vN', '01832007891');
INSERT INTO APP_USER
(USER_ID, NAME, EMAIL, PASSWORD, PHONE)
VALUES
(8956, 'Md. Faisal Ahmed', 'faisal.ahmed@gmail.com',
 'F@7xP2!kM', '01933002345');
INSERT INTO APP_USER
(USER_ID, NAME, EMAIL, PASSWORD, PHONE)
VALUES
(3267, 'Nabila Sultana', 'nabila.sultana@gmail.com',
 'N#4vT8@qW', '01634005678');
INSERT INTO APP_USER
(USER_ID, NAME, EMAIL, PASSWORD, PHONE)
VALUES
(5419, 'Arman Kabir', 'arman.kabir@gmail.com',
 'A@6zL3#rP', '01535008912');
INSERT INTO APP_USER
(USER_ID, NAME, EMAIL, PASSWORD, PHONE)
VALUES
(1723, 'Fahim Rahman', 'fahim1723@gmail.com', 'F@6hR8#kP', '01711011223');
INSERT INTO APP_USER
(USER_ID, NAME, EMAIL, PASSWORD, PHONE)
VALUES
(2846, 'Jannatul Ferdous', 'jannatul2846@gmail.com', 'J#7nF3@xL', '01822022334');
INSERT INTO APP_USER
(USER_ID, NAME, EMAIL, PASSWORD, PHONE)
VALUES
(3957, 'Imran Hossain', 'imran3957@gmail.com', 'I@5mH9#qR', '01933033445');
INSERT INTO APP_USER
(USER_ID, NAME, EMAIL, PASSWORD, PHONE)
VALUES
(4068, 'Samia Islam', 'samia4068@gmail.com', 'S#4mI8@vT', '01644044556');
INSERT INTO APP_USER
(USER_ID, NAME, EMAIL, PASSWORD, PHONE)
VALUES
(5179, 'Rashed Kabir', 'rashed5179@gmail.com', 'R@8sK2#nM', '01555055667');
INSERT INTO APP_USER
(USER_ID, NAME, EMAIL, PASSWORD, PHONE)
VALUES
(6284, 'Nadia Sultana', 'nadia6284@gmail.com', 'N@4dS7#pL', '01366066778');
INSERT INTO APP_USER
(USER_ID, NAME, EMAIL, PASSWORD, PHONE)
VALUES
(7395, 'Mahmud Hasan', 'mahmud7395@gmail.com', 'M#8hH3@qR', '01777077889');
INSERT INTO APP_USER
(USER_ID, NAME, EMAIL, PASSWORD, PHONE)
VALUES
(8406, 'Tania Akter', 'tania8406@gmail.com', 'T@5nA9#vK', '01888088990');
INSERT INTO APP_USER
(USER_ID, NAME, EMAIL, PASSWORD, PHONE)
VALUES
(6531, 'Rafiq Hasan', 'rafiq.hasan@gmail.com', 'R@7mK2#xP', '01741002345');
INSERT INTO APP_USER
(USER_ID, NAME, EMAIL, PASSWORD, PHONE)
VALUES
(7648, 'Maliha Rahman', 'maliha.rahman@gmail.com', 'M#4qT8@vN', '01842005678');
INSERT INTO APP_USER
(USER_ID, NAME, EMAIL, PASSWORD, PHONE)
VALUES
(8752, 'Sakib Ahmed', 'sakib.ahmed@gmail.com', 'S@6pL3#rW', '01943007891');
INSERT INTO APP_USER
(USER_ID, NAME, EMAIL, PASSWORD, PHONE)
VALUES
(9864, 'Farzana Islam', 'farzana.islam@gmail.com', 'F#8xN2@kQ', '01644003456');
INSERT INTO APP_USER
(USER_ID, NAME, EMAIL, PASSWORD, PHONE)
VALUES
(1357, 'Ayesha Rahman', 'ayesha.rahman@gmail.com',
'Q7@mK2#x', '01741001234');
INSERT INTO APP_USER
(USER_ID, NAME, EMAIL, PASSWORD, PHONE)
VALUES
(2468, 'Nabil Hasan', 'nabil.hasan@gmail.com',
'R4#vP8@q', '01842002345');
INSERT INTO APP_USER
(USER_ID, NAME, EMAIL, PASSWORD, PHONE)
VALUES
(3579, 'Sanjida Akter', 'sanjida.akter@gmail.com',
'T9@wL5#n', '01943003456');
INSERT INTO APP_USER
(USER_ID, NAME, EMAIL, PASSWORD, PHONE)
VALUES
(4680, 'Adnan Karim', 'adnan.karim@gmail.com',
'Y6#kM3@r', '01644004567');
-- 3. PARENT
INSERT INTO PARENT
(USER_ID, NID, GENDER, RELATIONSHIP_TO_CHILD, OCCUPATION, LOCATION_ID)
VALUES
(1047, '1023456789', 'Male', 'Father', 'Businessman', 1205);
INSERT INTO PARENT
(USER_ID, NID, GENDER, RELATIONSHIP_TO_CHILD, OCCUPATION, LOCATION_ID)
VALUES
(2183, '2134567890', 'Female', 'Mother', 'Teacher', 2387);
INSERT INTO PARENT
(USER_ID, NID, GENDER, RELATIONSHIP_TO_CHILD, OCCUPATION, LOCATION_ID)
VALUES
(3276, '3245678901', 'Male', 'Father', 'Engineer', 3412);
INSERT INTO PARENT
(USER_ID, NID, GENDER, RELATIONSHIP_TO_CHILD, OCCUPATION, LOCATION_ID)
VALUES
(4391, '4356789012', 'Female', 'Mother', 'Banker', 4679);
INSERT INTO PARENT
(USER_ID, NID, GENDER, RELATIONSHIP_TO_CHILD, OCCUPATION, LOCATION_ID)
VALUES
(5642, '5467890123', 'Female', 'Guardian', 'Doctor', 5823);
-- 4. PARENT_EMERGENCY_CONTACT
INSERT INTO PARENT_EMERGENCY_CONTACT
(PARENT_ID, EMERGENCY_CONTACT)
VALUES (1047, '01811003456');
INSERT INTO PARENT_EMERGENCY_CONTACT
(PARENT_ID, EMERGENCY_CONTACT)
VALUES (1047, '01911007823');
INSERT INTO PARENT_EMERGENCY_CONTACT
(PARENT_ID, EMERGENCY_CONTACT)
VALUES (2183, '01822004567');
INSERT INTO PARENT_EMERGENCY_CONTACT
(PARENT_ID, EMERGENCY_CONTACT)
VALUES (3276, '01933006789');
INSERT INTO PARENT_EMERGENCY_CONTACT
(PARENT_ID, EMERGENCY_CONTACT)
VALUES (4391, '01644002341');
INSERT INTO PARENT_EMERGENCY_CONTACT
(PARENT_ID, EMERGENCY_CONTACT)
VALUES (5642, '01555007812');
-- 5. CHILD_PROFILE
INSERT INTO CHILD_PROFILE
(CHILD_ID, PARENT_ID, NAME, MEDICAL_INFO, DATE_OF_BIRTH, GENDER,
 COMMUNICATION_LEVEL, SEVERITY_LEVEL,
 SPECIAL_NEED, STATUS, REGISTRATION_DATE)
VALUES
(5038, 1047, 'Arif Rahman', MEDICAL_INFO_TYPE('Autism Spectrum Disorder', 'B+', 'No major medical history'), DATE '2018-03-15', 'Male',
 'Verbal', 'Level 2 - Moderate',
 'Speech and social interaction support', 'Active', DATE '2026-08-01');
INSERT INTO CHILD_PROFILE
(CHILD_ID, PARENT_ID, NAME, MEDICAL_INFO, DATE_OF_BIRTH, GENDER,
 COMMUNICATION_LEVEL, SEVERITY_LEVEL,
 SPECIAL_NEED, STATUS, REGISTRATION_DATE)
VALUES
(5176, 1047, 'Ayan Rahman', MEDICAL_INFO_TYPE('Developmental Delay', 'B+', 'History of delayed speech'), DATE '2020-07-22', 'Male',
 'Limited Verbal', 'Level 1 - Mild',
 'Speech therapy', 'Active', DATE '2026-08-02');
INSERT INTO CHILD_PROFILE
(CHILD_ID, PARENT_ID, NAME, MEDICAL_INFO, DATE_OF_BIRTH, GENDER,
 COMMUNICATION_LEVEL, SEVERITY_LEVEL,
 SPECIAL_NEED, STATUS, REGISTRATION_DATE)
VALUES
(6249, 2183, 'Mira Hasan', MEDICAL_INFO_TYPE('Autism Spectrum Disorder', 'A+', 'Sensory sensitivity'), DATE '2017-11-10', 'Female',
 'Non-Verbal', 'Level 3 - High support',
 'Communication and occupational therapy', 'Active', DATE '2026-08-03');
INSERT INTO CHILD_PROFILE
(CHILD_ID, PARENT_ID, NAME, MEDICAL_INFO, DATE_OF_BIRTH, GENDER,
 COMMUNICATION_LEVEL, SEVERITY_LEVEL,
 SPECIAL_NEED, STATUS, REGISTRATION_DATE)
VALUES
(7385, 3276, 'Rafi Karim', MEDICAL_INFO_TYPE('ADHD', 'O+', 'Attention difficulties'), DATE '2019-05-18', 'Male',
 'Verbal', 'Level 1 - Mild',
 'Behavioral support', 'Active', DATE '2026-08-04');
INSERT INTO CHILD_PROFILE
(CHILD_ID, PARENT_ID, NAME, MEDICAL_INFO, DATE_OF_BIRTH, GENDER,
 COMMUNICATION_LEVEL, SEVERITY_LEVEL,
 SPECIAL_NEED, STATUS, REGISTRATION_DATE)
VALUES
(8462, 4391, 'Nadia Akter', MEDICAL_INFO_TYPE('Learning Disability', 'AB+', 'Difficulty with reading and writing'), DATE '2018-09-25', 'Female',
 'Verbal', 'Level 2 - Moderate',
 'Special education support', 'Active', DATE '2026-08-05');
-- 6. ORGANISATION
INSERT INTO ORGANISATION
(ORG_ID, LOC_ID, NAME, OFFICIAL_EMAIL, CONTACT, OPERATING_HOUR)
VALUES
(7134, 1205, 'Hope Autism Center',
 'info@hopeautism.org', '01721004567', '8:00 AM - 5:00 PM');
INSERT INTO ORGANISATION
(ORG_ID, LOC_ID, NAME, OFFICIAL_EMAIL, CONTACT, OPERATING_HOUR)
VALUES
(8261, 2387, 'Chattogram Child Development Center',
 'info@ccdc.org', '01822007891', '9:00 AM - 6:00 PM');
INSERT INTO ORGANISATION
(ORG_ID, LOC_ID, NAME, OFFICIAL_EMAIL, CONTACT, OPERATING_HOUR)
VALUES
(9347, 3412, 'Rajshahi Special Care Foundation',
 'info@rscf.org', '01923002345', '8:30 AM - 4:30 PM');
INSERT INTO ORGANISATION
(ORG_ID, LOC_ID, NAME, OFFICIAL_EMAIL, CONTACT, OPERATING_HOUR)
VALUES
(6452, 4679, 'Khulna Inclusive Learning Center',
 'info@kilc.org', '01624005678', '9:00 AM - 5:00 PM');
INSERT INTO ORGANISATION
(ORG_ID, LOC_ID, NAME, OFFICIAL_EMAIL, CONTACT, OPERATING_HOUR)
VALUES
(5783, 5823, 'Sylhet Child Support Center',
 'info@scsc.org', '01525008912', '8:00 AM - 4:00 PM');
-- 7. ORGANISATION_FACILITY
INSERT INTO ORGANISATION_FACILITY
(ORG_ID, FACILITY_ID, NAME, DESCRIPTION)
VALUES
(7134, 301, 'Therapy Room',
 'Dedicated room for individual therapy sessions');
INSERT INTO ORGANISATION_FACILITY
(ORG_ID, FACILITY_ID, NAME, DESCRIPTION)
VALUES
(7134, 307, 'Sensory Room',
 'Sensory stimulation and relaxation facility');
INSERT INTO ORGANISATION_FACILITY
(ORG_ID, FACILITY_ID, NAME, DESCRIPTION)
VALUES
(8261, 412, 'Speech Therapy Room',
 'Room equipped for speech and communication therapy');
INSERT INTO ORGANISATION_FACILITY
(ORG_ID, FACILITY_ID, NAME, DESCRIPTION)
VALUES
(9347, 528, 'Assessment Room',
 'Private room for child assessment and evaluation');
INSERT INTO ORGANISATION_FACILITY
(ORG_ID, FACILITY_ID, NAME, DESCRIPTION)
VALUES
(6452, 634, 'Learning Lab',
 'Specialized learning environment for children');
INSERT INTO ORGANISATION_FACILITY
(ORG_ID, FACILITY_ID, NAME, DESCRIPTION)
VALUES
(5783, 745, 'Play Therapy Area',
 'Safe indoor area for therapeutic play');
INSERT INTO ORGANISATION_FACILITY
(ORG_ID, FACILITY_ID, NAME, DESCRIPTION)
VALUES
(5783, 752, 'Parent Counseling Room',
 'Private space for parent counseling sessions');
-- 8. ORGANISATION_SERVICE
INSERT INTO ORGANISATION_SERVICE
(ORG_SER_ID, ORG_ID, FEE, CAPACITY, DURATION, AGE_GROUP, SERVICE_NAME, DESCRIPTION)
VALUES
(4521, 7134, 2500.00, 20, 60, '3-12 years',
 'Speech Therapy',
 'Individual speech and communication therapy sessions');
INSERT INTO ORGANISATION_SERVICE
(ORG_SER_ID, ORG_ID, FEE, CAPACITY, DURATION, AGE_GROUP, SERVICE_NAME, DESCRIPTION)
VALUES
(4678, 7134, 3000.00, 15, 60, '3-12 years',
 'Occupational Therapy',
 'Occupational therapy for sensory and daily living skills');
INSERT INTO ORGANISATION_SERVICE
(ORG_SER_ID, ORG_ID, FEE, CAPACITY, DURATION, AGE_GROUP, SERVICE_NAME, DESCRIPTION)
VALUES
(5832, 8261, 2000.00, 18, 45, '4-14 years',
 'Behavioral Therapy',
 'Structured behavioral intervention sessions');
INSERT INTO ORGANISATION_SERVICE
(ORG_SER_ID, ORG_ID, FEE, CAPACITY, DURATION, AGE_GROUP, SERVICE_NAME, DESCRIPTION)
VALUES
(6195, 9347, 1800.00, 20, 60, '5-15 years',
 'Child Assessment',
 'Developmental and behavioral assessment service');
INSERT INTO ORGANISATION_SERVICE
(ORG_SER_ID, ORG_ID, FEE, CAPACITY, DURATION, AGE_GROUP, SERVICE_NAME, DESCRIPTION)
VALUES
(7346, 6452, 1500.00, 25, 60, '6-16 years',
 'Special Education',
 'Individualized educational support for children');
INSERT INTO ORGANISATION_SERVICE
(ORG_SER_ID, ORG_ID, FEE, CAPACITY, DURATION, AGE_GROUP, SERVICE_NAME, DESCRIPTION)
VALUES
(8457, 5783, 2200.00, 15, 45, '3-12 years',
 'Play Therapy',
 'Therapeutic play sessions for communication and social development');
INSERT INTO ORGANISATION_SERVICE
(ORG_SER_ID, ORG_ID, FEE, CAPACITY, DURATION, AGE_GROUP, SERVICE_NAME, DESCRIPTION)
VALUES
(8914, 5783, 1200.00, 10, 60, 'Parents',
 'Parent Counseling',
 'Counseling and guidance for parents and guardians');
-- 9. CHILD_SERVICE_RECORD
INSERT INTO CHILD_SERVICE_RECORD
(RECORD_ID, CHILD_ID, ORG_SER_ID, ASSESSMENT_SUMMARY,
 SERVICE_GOAL, PROGRESS_LEVEL, STATUS, LAST_SESSION)
VALUES
(6317, 5038, 4521,
 'Moderate difficulty in expressive communication',
 'Improve speech clarity and vocabulary',
 'Improving',
 'Active',
 DATE '2026-08-08');
INSERT INTO CHILD_SERVICE_RECORD
(RECORD_ID, CHILD_ID, ORG_SER_ID, ASSESSMENT_SUMMARY,
 SERVICE_GOAL, PROGRESS_LEVEL, STATUS, LAST_SESSION)
VALUES
(7482, 5038, 4678,
 'Sensory processing difficulties observed',
 'Improve sensory regulation and daily living skills',
 'Beginning',
 'Active',
 DATE '2026-08-07');
INSERT INTO CHILD_SERVICE_RECORD
(RECORD_ID, CHILD_ID, ORG_SER_ID, ASSESSMENT_SUMMARY,
 SERVICE_GOAL, PROGRESS_LEVEL, STATUS, LAST_SESSION)
VALUES
(8156, 5176, 4521,
 'Limited verbal communication',
 'Develop functional communication skills',
 'Improving',
 'Active',
 DATE '2026-08-06');
INSERT INTO CHILD_SERVICE_RECORD
(RECORD_ID, CHILD_ID, ORG_SER_ID, ASSESSMENT_SUMMARY,
 SERVICE_GOAL, PROGRESS_LEVEL, STATUS, LAST_SESSION)
VALUES
(9264, 6249, 5832,
 'Difficulty with behavioral regulation',
 'Improve social behavior and emotional regulation',
 'Beginning',
 'Active',
 DATE '2026-08-08');
INSERT INTO CHILD_SERVICE_RECORD
(RECORD_ID, CHILD_ID, ORG_SER_ID, ASSESSMENT_SUMMARY,
 SERVICE_GOAL, PROGRESS_LEVEL, STATUS, LAST_SESSION)
VALUES
(3579, 7385, 6195,
 'Attention and concentration difficulties',
 'Assess developmental and behavioral progress',
 'Completed',
 'Completed',
 DATE '2026-08-05');
INSERT INTO CHILD_SERVICE_RECORD
(RECORD_ID, CHILD_ID, ORG_SER_ID, ASSESSMENT_SUMMARY,
 SERVICE_GOAL, PROGRESS_LEVEL, STATUS, LAST_SESSION)
VALUES
(4826, 8462, 7346,
 'Difficulty with reading and writing',
 'Improve academic and learning skills',
 'Improving',
 'Active',
 DATE '2026-08-09');
-- 10. ATTENDANCE
INSERT INTO ATTENDANCE
(RECORD_ID, SESSION_DATE, STATUS)
VALUES
(6317, DATE '2026-08-01', 'Present');
INSERT INTO ATTENDANCE
(RECORD_ID, SESSION_DATE, STATUS)
VALUES
(6317, DATE '2026-08-03', 'Present');
INSERT INTO ATTENDANCE
(RECORD_ID, SESSION_DATE, STATUS)
VALUES
(6317, DATE '2026-08-05', 'Absent');
INSERT INTO ATTENDANCE
(RECORD_ID, SESSION_DATE, STATUS)
VALUES
(6317, DATE '2026-08-08', 'Present');
INSERT INTO ATTENDANCE
(RECORD_ID, SESSION_DATE, STATUS)
VALUES
(7482, DATE '2026-08-02', 'Present');
INSERT INTO ATTENDANCE
(RECORD_ID, SESSION_DATE, STATUS)
VALUES
(7482, DATE '2026-08-04', 'Present');
INSERT INTO ATTENDANCE
(RECORD_ID, SESSION_DATE, STATUS)
VALUES
(7482, DATE '2026-08-07', 'Present');
INSERT INTO ATTENDANCE
(RECORD_ID, SESSION_DATE, STATUS)
VALUES
(8156, DATE '2026-08-01', 'Present');
INSERT INTO ATTENDANCE
(RECORD_ID, SESSION_DATE, STATUS)
VALUES
(8156, DATE '2026-08-04', 'Absent');
INSERT INTO ATTENDANCE
(RECORD_ID, SESSION_DATE, STATUS)
VALUES
(8156, DATE '2026-08-06', 'Present');
INSERT INTO ATTENDANCE
(RECORD_ID, SESSION_DATE, STATUS)
VALUES
(9264, DATE '2026-08-03', 'Present');
INSERT INTO ATTENDANCE
(RECORD_ID, SESSION_DATE, STATUS)
VALUES
(9264, DATE '2026-08-06', 'Present');
INSERT INTO ATTENDANCE
(RECORD_ID, SESSION_DATE, STATUS)
VALUES
(9264, DATE '2026-08-08', 'Absent');
INSERT INTO ATTENDANCE
(RECORD_ID, SESSION_DATE, STATUS)
VALUES
(3579, DATE '2026-08-01', 'Present');
INSERT INTO ATTENDANCE
(RECORD_ID, SESSION_DATE, STATUS)
VALUES
(3579, DATE '2026-08-03', 'Present');
INSERT INTO ATTENDANCE
(RECORD_ID, SESSION_DATE, STATUS)
VALUES
(4826, DATE '2026-08-02', 'Present');
INSERT INTO ATTENDANCE
(RECORD_ID, SESSION_DATE, STATUS)
VALUES
(4826, DATE '2026-08-05', 'Present');
INSERT INTO ATTENDANCE
(RECORD_ID, SESSION_DATE, STATUS)
VALUES
(4826, DATE '2026-08-09', 'Present');
-- 11. PAYMENT
INSERT INTO PAYMENT
(PAYMENT_ID, ORG_SER_ID, AMOUNT, PAYMENT_DATE, METHOD, STATUS)
VALUES
(6721, 4521, 2500.00, DATE '2026-08-08', 'Cash', 'Paid');
INSERT INTO PAYMENT
(PAYMENT_ID, ORG_SER_ID, AMOUNT, PAYMENT_DATE, METHOD, STATUS)
VALUES
(7843, 4678, 3000.00, DATE '2026-08-08', 'Mobile Banking', 'Paid');
INSERT INTO PAYMENT
(PAYMENT_ID, ORG_SER_ID, AMOUNT, PAYMENT_DATE, METHOD, STATUS)
VALUES
(9156, 4521, 2500.00, DATE '2026-08-07', 'Bank Transfer', 'Paid');
INSERT INTO PAYMENT
(PAYMENT_ID, ORG_SER_ID, AMOUNT, PAYMENT_DATE, METHOD, STATUS)
VALUES
(3268, 5832, 2000.00, DATE '2026-08-08', 'Mobile Banking', 'Paid');
INSERT INTO PAYMENT
(PAYMENT_ID, ORG_SER_ID, AMOUNT, PAYMENT_DATE, METHOD, STATUS)
VALUES
(5417, 6195, 1800.00, DATE '2026-08-05', 'Cash', 'Paid');
INSERT INTO PAYMENT
(PAYMENT_ID, ORG_SER_ID, AMOUNT, PAYMENT_DATE, METHOD, STATUS)
VALUES
(8632, 7346, 1500.00, DATE '2026-08-09', 'Bank Transfer', 'Paid');
INSERT INTO PAYMENT
(PAYMENT_ID, ORG_SER_ID, AMOUNT, PAYMENT_DATE, METHOD, STATUS)
VALUES
(2974, 4521, 2500.00, DATE '2026-08-09', 'Mobile Banking', 'Paid');
INSERT INTO PAYMENT
(PAYMENT_ID, ORG_SER_ID, AMOUNT, PAYMENT_DATE, METHOD, STATUS)
VALUES
(4386, 4678, 3000.00, DATE '2026-08-06', 'Cash', 'Pending');
INSERT INTO PAYMENT
(PAYMENT_ID, ORG_SER_ID, AMOUNT, PAYMENT_DATE, METHOD, STATUS)
VALUES
(7519, 5832, 2000.00, DATE '2026-08-07', 'Bank Transfer', 'Paid');
INSERT INTO PAYMENT
(PAYMENT_ID, ORG_SER_ID, AMOUNT, PAYMENT_DATE, METHOD, STATUS)
VALUES
(8645, 6195, 1800.00, DATE '2026-08-06', 'Mobile Banking', 'Pending');
INSERT INTO PAYMENT
(PAYMENT_ID, ORG_SER_ID, AMOUNT, PAYMENT_DATE, METHOD, STATUS)
VALUES
(3952, 7346, 1500.00, DATE '2026-08-08', 'Cash', 'Paid');
-- 12. PAYS
INSERT INTO PAYS
(PAYMENT_ID, PARENT_ID, RECORD_ID)
VALUES
(6721, 1047, 6317);
INSERT INTO PAYS
(PAYMENT_ID, PARENT_ID, RECORD_ID)
VALUES
(7843, 1047, 7482);
INSERT INTO PAYS
(PAYMENT_ID, PARENT_ID, RECORD_ID)
VALUES
(9156, 1047, 8156);
INSERT INTO PAYS
(PAYMENT_ID, PARENT_ID, RECORD_ID)
VALUES
(3268, 2183, 9264);
INSERT INTO PAYS
(PAYMENT_ID, PARENT_ID, RECORD_ID)
VALUES
(5417, 3276, 3579);
INSERT INTO PAYS
(PAYMENT_ID, PARENT_ID, RECORD_ID)
VALUES
(2974, 1047, 6317);
INSERT INTO PAYS
(PAYMENT_ID, PARENT_ID, RECORD_ID)
VALUES
(4386, 1047, 7482);
INSERT INTO PAYS
(PAYMENT_ID, PARENT_ID, RECORD_ID)
VALUES
(7519, 2183, 9264);
INSERT INTO PAYS
(PAYMENT_ID, PARENT_ID, RECORD_ID)
VALUES
(8645, 3276, 3579);
INSERT INTO PAYS
(PAYMENT_ID, PARENT_ID, RECORD_ID)
VALUES
(8632, 4391, 4826);
INSERT INTO PAYS
(PAYMENT_ID, PARENT_ID, RECORD_ID)
VALUES
(3952, 4391, 4826);
-- 13. EMPLOYEE
INSERT INTO EMPLOYEE
(EMPLOYEE_ID, ORG_ID, GENDER, STATUS, NID)
VALUES
(6718, 7134, 'Male', 'Active', '1987654321');
INSERT INTO EMPLOYEE
(EMPLOYEE_ID, ORG_ID, GENDER, STATUS, NID)
VALUES
(7842, 8261, 'Female', 'Active', '2876543210');
INSERT INTO EMPLOYEE
(EMPLOYEE_ID, ORG_ID, GENDER, STATUS, NID)
VALUES
(8956, 9347, 'Male', 'Active', '3765432109');
INSERT INTO EMPLOYEE
(EMPLOYEE_ID, ORG_ID, GENDER, STATUS, NID)
VALUES
(3267, 6452, 'Female', 'Active', '4654321098');
INSERT INTO EMPLOYEE
(EMPLOYEE_ID, ORG_ID, GENDER, STATUS, NID)
VALUES
(5419, 5783, 'Male', 'Active', '5543210987');
INSERT INTO EMPLOYEE
(EMPLOYEE_ID, ORG_ID, GENDER, STATUS, NID)
VALUES
(1723, 7134, 'Female', 'Active', '6123456789');
INSERT INTO EMPLOYEE
(EMPLOYEE_ID, ORG_ID, GENDER, STATUS, NID)
VALUES
(2846, 7134, 'Male', 'Active', '7234567890');
INSERT INTO EMPLOYEE
(EMPLOYEE_ID, ORG_ID, GENDER, STATUS, NID)
VALUES
(3957, 8261, 'Female', 'Active', '8345678901');
INSERT INTO EMPLOYEE
(EMPLOYEE_ID, ORG_ID, GENDER, STATUS, NID)
VALUES
(4068, 8261, 'Male', 'Active', '9456789012');
INSERT INTO EMPLOYEE
(EMPLOYEE_ID, ORG_ID, GENDER, STATUS, NID)
VALUES
(5179, 9347, 'Female', 'Active', '1567890123');
INSERT INTO EMPLOYEE
(EMPLOYEE_ID, ORG_ID, GENDER, STATUS, NID)
VALUES
(6284, 7134, 'Male', 'Active', '2678901234');
INSERT INTO EMPLOYEE
(EMPLOYEE_ID, ORG_ID, GENDER, STATUS, NID)
VALUES
(7395, 6452, 'Female', 'Active', '3789012345');
INSERT INTO EMPLOYEE
(EMPLOYEE_ID, ORG_ID, GENDER, STATUS, NID)
VALUES
(8406, 5783, 'Male', 'Active', '4890123456');
INSERT INTO EMPLOYEE
(EMPLOYEE_ID, ORG_ID, GENDER, STATUS, NID)
VALUES
(6531, 7134, 'Male', 'Active', '6734567891');
INSERT INTO EMPLOYEE
(EMPLOYEE_ID, ORG_ID, GENDER, STATUS, NID)
VALUES
(7648, 8261, 'Female', 'Active', '7823456789');
INSERT INTO EMPLOYEE
(EMPLOYEE_ID, ORG_ID, GENDER, STATUS, NID)
VALUES
(8752, 9347, 'Male', 'Active', '8912345678');
INSERT INTO EMPLOYEE
(EMPLOYEE_ID, ORG_ID, GENDER, STATUS, NID)
VALUES
(9864, 5783, 'Female', 'Active', '9056781234');
INSERT INTO EMPLOYEE
(EMPLOYEE_ID, ORG_ID, GENDER, STATUS, NID)
VALUES
(2468, 6452, 'Male', 'Active', '5234567890');
INSERT INTO EMPLOYEE
(EMPLOYEE_ID, ORG_ID, GENDER, STATUS, NID)
VALUES
(3579, 5783, 'Female', 'Active', '6345678901');
INSERT INTO EMPLOYEE
(EMPLOYEE_ID, ORG_ID, GENDER, STATUS, NID)
VALUES
(4680, 5783, 'Male', 'Active', '7456789012');
INSERT INTO EMPLOYEE
(EMPLOYEE_ID, ORG_ID, GENDER, STATUS, NID)
VALUES
(1357, 6452, 'Female', 'Active', '4123456789');
-- 14. HR_ADMIN
INSERT ALL
    INTO HR_ADMIN
    (HR_ID, SUPERVISOR_ID, DEPARTMENT, REFERRAL_AUTHORITY,
     PERMISSION_LEVEL, STATUS)
    VALUES
    (6718, NULL, 'Administration', 'Authorized',
     'High', 'Active')
    INTO HR_ADMIN
    (HR_ID, SUPERVISOR_ID, DEPARTMENT, REFERRAL_AUTHORITY,
     PERMISSION_LEVEL, STATUS)
    VALUES
    (1723, 6718, 'Human Resources', 'Authorized',
     'Medium', 'Active')
    INTO HR_ADMIN
    (HR_ID, SUPERVISOR_ID, DEPARTMENT, REFERRAL_AUTHORITY,
     PERMISSION_LEVEL, STATUS)
    VALUES
    (2846, 6718, 'Referral Management', 'Authorized',
     'Medium', 'Active')
    INTO HR_ADMIN
    (HR_ID, SUPERVISOR_ID, DEPARTMENT, REFERRAL_AUTHORITY,
     PERMISSION_LEVEL, STATUS)
    VALUES
    (7842, NULL, 'Human Resources', 'Authorized',
     'High', 'Active')
    INTO HR_ADMIN
    (HR_ID, SUPERVISOR_ID, DEPARTMENT, REFERRAL_AUTHORITY,
     PERMISSION_LEVEL, STATUS)
    VALUES
    (3957, 7842, 'Human Resources', 'Authorized',
     'Medium', 'Active')
    INTO HR_ADMIN
    (HR_ID, SUPERVISOR_ID, DEPARTMENT, REFERRAL_AUTHORITY,
     PERMISSION_LEVEL, STATUS)
    VALUES
    (8956, NULL, 'Referral Management', 'Authorized',
     'High', 'Active')
SELECT * FROM DUAL;
INSERT INTO HR_ADMIN
(HR_ID, SUPERVISOR_ID, DEPARTMENT, REFERRAL_AUTHORITY,
PERMISSION_LEVEL, STATUS)
VALUES
(1357, NULL, 'Administration', 'Authorized',
'High', 'Active');
INSERT INTO HR_ADMIN
(HR_ID, SUPERVISOR_ID, DEPARTMENT, REFERRAL_AUTHORITY,
PERMISSION_LEVEL, STATUS)
VALUES
(2468, 1357, 'Human Resources', 'Authorized',
'Medium', 'Active');
INSERT INTO HR_ADMIN
(HR_ID, SUPERVISOR_ID, DEPARTMENT, REFERRAL_AUTHORITY,
 PERMISSION_LEVEL, STATUS)
VALUES
(3579, NULL, 'Administration', 'Authorized',
 'High', 'Active');
INSERT INTO HR_ADMIN
(HR_ID, SUPERVISOR_ID, DEPARTMENT, REFERRAL_AUTHORITY,
 PERMISSION_LEVEL, STATUS)
VALUES
(4680, 3579, 'Human Resources', 'Authorized',
 'Medium', 'Active');
-- 15. SERVICE_PROVIDER
INSERT INTO SERVICE_PROVIDER
(PROVIDER_ID, SPECIALIZATION)
VALUES
(6531, 'Occupational Therapist');
INSERT INTO SERVICE_PROVIDER
(PROVIDER_ID, SPECIALIZATION)
VALUES
(4068, 'Behavioral Therapist');
INSERT INTO SERVICE_PROVIDER
(PROVIDER_ID, SPECIALIZATION)
VALUES
(7648, 'Special Educator');
INSERT INTO SERVICE_PROVIDER
(PROVIDER_ID, SPECIALIZATION)
VALUES
(5179, 'Psychologist');
INSERT INTO SERVICE_PROVIDER
(PROVIDER_ID, SPECIALIZATION)
VALUES
(6284, 'Speech Therapist');
INSERT INTO SERVICE_PROVIDER
(PROVIDER_ID, SPECIALIZATION)
VALUES
(8752, 'Occupational Therapist');
INSERT INTO SERVICE_PROVIDER
(PROVIDER_ID, SPECIALIZATION)
VALUES
(3267, 'Special Educator');
INSERT INTO SERVICE_PROVIDER
(PROVIDER_ID, SPECIALIZATION)
VALUES
(5419, 'Child Development Specialist');
INSERT INTO SERVICE_PROVIDER
(PROVIDER_ID, SPECIALIZATION)
VALUES
(7395, 'Physiotherapist');
INSERT INTO SERVICE_PROVIDER
(PROVIDER_ID, SPECIALIZATION)
VALUES
(8406, 'Psychologist');
INSERT INTO SERVICE_PROVIDER
(PROVIDER_ID, SPECIALIZATION)
VALUES
(9864, 'Special Educator');
-- 16. REFERRAL
INSERT INTO REFERRAL
(REFERRAL_ID, CHILD_ID, FROM_ORG_ID, TO_ORG_ID, HR_ID,
 REFERRAL_DATE, REASON, STATUS)
VALUES
(8125, 5038, 7134, 8261, 6718,
 DATE '2026-08-10',
 'Child requires specialized speech therapy and developmental assessment',
 'Pending');
INSERT INTO REFERRAL
(REFERRAL_ID, CHILD_ID, FROM_ORG_ID, TO_ORG_ID, HR_ID,
 REFERRAL_DATE, REASON, STATUS)
VALUES
(9347, 5176, 7134, 9347, 6718,
 DATE '2026-08-09',
 'Further psychological assessment and behavioral support recommended',
 'Approved');
INSERT INTO REFERRAL
(REFERRAL_ID, CHILD_ID, FROM_ORG_ID, TO_ORG_ID, HR_ID,
 REFERRAL_DATE, REASON, STATUS)
VALUES
(7462, 6249, 8261, 6452, 7842,
 DATE '2026-08-08',
 'Special education support and individualized learning program required',
 'Pending');
INSERT INTO REFERRAL
(REFERRAL_ID, CHILD_ID, FROM_ORG_ID, TO_ORG_ID, HR_ID,
 REFERRAL_DATE, REASON, STATUS)
VALUES
(6584, 7385, 9347, 5783, 8956,
 DATE '2026-08-07',
 'Child requires occupational therapy and daily living skill training',
 'Approved');
INSERT INTO REFERRAL
(REFERRAL_ID, CHILD_ID, FROM_ORG_ID, TO_ORG_ID, HR_ID,
 REFERRAL_DATE, REASON, STATUS)
VALUES
(5296, 8462, 6452, 7134, 1357,
 DATE '2026-08-06',
 'Developmental follow-up and multidisciplinary support recommended',
 'Completed');
-- 17. SERVICE_ASSIGNMENT
INSERT INTO SERVICE_ASSIGNMENT
(ASSIGNMENT_ID, PROVIDER_ID, RECORD_ID, ASSIGNMENT_DATE, STATUS)
VALUES
(7812, 6284, 6317, DATE '2026-08-10', 'Active');
INSERT INTO SERVICE_ASSIGNMENT
(ASSIGNMENT_ID, PROVIDER_ID, RECORD_ID, ASSIGNMENT_DATE, STATUS)
VALUES
(8643, 6531, 7482, DATE '2026-08-10', 'Active');
INSERT INTO SERVICE_ASSIGNMENT
(ASSIGNMENT_ID, PROVIDER_ID, RECORD_ID, ASSIGNMENT_DATE, STATUS)
VALUES
(9257, 6284, 8156, DATE '2026-08-09', 'Active');
INSERT INTO SERVICE_ASSIGNMENT
(ASSIGNMENT_ID, PROVIDER_ID, RECORD_ID, ASSIGNMENT_DATE, STATUS)
VALUES
(6438, 4068, 9264, DATE '2026-08-09', 'Completed');
INSERT INTO SERVICE_ASSIGNMENT
(ASSIGNMENT_ID, PROVIDER_ID, RECORD_ID, ASSIGNMENT_DATE, STATUS)
VALUES
(5376, 5179, 3579, DATE '2026-08-08', 'Active');
-- 18. SCHEDULE
INSERT INTO SCHEDULE
(SCH_ID, PROVIDER_ID, ORG_SER_ID, START_TIME, END_TIME,
 AVAILABLE_DAY, STATUS)
VALUES
(3185, 6531, 4678, '09:00 AM', '11:00 AM',
 'Sunday', 'Active');
INSERT INTO SCHEDULE
(SCH_ID, PROVIDER_ID, ORG_SER_ID, START_TIME, END_TIME,
 AVAILABLE_DAY, STATUS)
VALUES
(4267, 4068, 5832, '10:00 AM', '12:00 PM',
 'Monday', 'Active');
INSERT INTO SCHEDULE
(SCH_ID, PROVIDER_ID, ORG_SER_ID, START_TIME, END_TIME,
 AVAILABLE_DAY, STATUS)
VALUES
(5392, 5179, 6195, '11:00 AM', '01:00 PM',
 'Tuesday', 'Active');
INSERT INTO SCHEDULE
(SCH_ID, PROVIDER_ID, ORG_SER_ID, START_TIME, END_TIME,
 AVAILABLE_DAY, STATUS)
VALUES
(6473, 6284, 4521, '02:00 PM', '04:00 PM',
 'Wednesday', 'Active');
INSERT INTO SCHEDULE
(SCH_ID, PROVIDER_ID, ORG_SER_ID, START_TIME, END_TIME,
 AVAILABLE_DAY, STATUS)
VALUES
(7528, 3267, 7346, '09:30 AM', '11:30 AM',
 'Thursday', 'Active');
INSERT INTO SCHEDULE
(SCH_ID, PROVIDER_ID, ORG_SER_ID, START_TIME, END_TIME,
 AVAILABLE_DAY, STATUS)
VALUES
(8641, 5419, 8457, '03:00 PM', '05:00 PM',
 'Sunday', 'Active');
INSERT INTO SCHEDULE
(SCH_ID, PROVIDER_ID, ORG_SER_ID, START_TIME, END_TIME,
 AVAILABLE_DAY, STATUS)
VALUES
(9753, 8406, 8914, '10:00 AM', '12:00 PM',
 'Tuesday', 'Active');
COMMIT;

COMMIT;
PROMPT AURA sample data insertion finished.

-- The bulk section uses sequences. Create them only after the original
-- fixed-ID sample rows exist so every sequence starts above current data.
@@sequences.sql

SET SERVEROUTPUT ON
SET DEFINE OFF


DECLARE
    TYPE t_str_list IS TABLE OF VARCHAR2(60);

    v_districts t_str_list := t_str_list(
        'Bagerhat','Bandarban','Barguna','Barishal','Bhola','Bogura','Brahmanbaria',
        'Chandpur','Chapainawabganj','Chattogram','Chuadanga','Cox''s Bazar','Cumilla',
        'Dhaka','Dinajpur','Faridpur','Feni','Gaibandha','Gazipur','Gopalganj','Habiganj',
        'Jamalpur','Jashore','Jhalokati','Jhenaidah','Joypurhat','Khagrachhari','Khulna',
        'Kishoreganj','Kurigram','Kushtia','Lakshmipur','Lalmonirhat','Madaripur','Magura',
        'Manikganj','Meherpur','Moulvibazar','Munshiganj','Mymensingh','Naogaon','Narail',
        'Narayanganj','Narsingdi','Natore','Netrokona','Nilphamari','Noakhali','Pabna',
        'Panchagarh','Patuakhali','Pirojpur','Rajbari','Rajshahi','Rangamati','Rangpur',
        'Satkhira','Shariatpur','Sherpur','Sirajganj','Sunamganj','Sylhet','Tangail','Thakurgaon'
    );

    v_org_suffix t_str_list := t_str_list('Autism Care Center', 'Child Development Foundation');

    v_facility_names t_str_list := t_str_list(
        'Therapy Room','Sensory Room','Assessment Room','Learning Lab','Play Therapy Area'
    );
    v_facility_desc t_str_list := t_str_list(
        'Dedicated room for individual therapy sessions',
        'Sensory stimulation and relaxation facility',
        'Private room for child assessment and evaluation',
        'Specialized learning environment for children',
        'Safe indoor area for therapeutic play'
    );

    v_service_names t_str_list := t_str_list(
        'Speech Therapy','Occupational Therapy','Behavioral Therapy','Early Intervention Program'
    );
    v_service_age t_str_list := t_str_list('2-6 years','3-10 years','4-12 years','1-5 years');

    v_specializations t_str_list := t_str_list(
        'Speech Therapist','Occupational Therapist','Behavioral Therapist','Special Educator'
    );

    v_loc_id      NUMBER;
    v_org_id      NUMBER;
    v_user_id     NUMBER;
    v_high_hr_id  NUMBER;
    v_org_name    VARCHAR2(150);
    v_dup_count   NUMBER;
    v_fac_pick    NUMBER;
    v_svc_pick    NUMBER;
    v_created     NUMBER := 0;
BEGIN
    FOR d IN 1 .. v_districts.COUNT LOOP
        FOR k IN 1 .. 2 LOOP
            v_org_name := v_districts(d) || ' ' || v_org_suffix(k);

            SELECT COUNT(*) INTO v_dup_count FROM ORGANISATION WHERE NAME = v_org_name;
            CONTINUE WHEN v_dup_count > 0;

            -- LOCATION
            v_loc_id := SEQ_LOCATION_ID.NEXTVAL;
            INSERT INTO LOCATION (LOCATION_ID, DISTRICT, AREA)
            VALUES (v_loc_id, v_districts(d), v_districts(d) || ' Sadar');

            -- ORGANISATION
            v_org_id := SEQ_ORG_ID.NEXTVAL;
            INSERT INTO ORGANISATION (ORG_ID, LOC_ID, NAME, OFFICIAL_EMAIL, CONTACT, OPERATING_HOUR)
            VALUES (
                v_org_id, v_loc_id, v_org_name,
                'info' || v_org_id || '@auratest.local',
                '017' || LPAD(TO_CHAR(v_org_id), 8, '0'),
                '9:00 AM - 5:00 PM'
            );

            -- FACILITIES (2 per org)
            FOR f IN 1 .. 2 LOOP
                v_fac_pick := MOD(d + k + f, 5) + 1;
                INSERT INTO ORGANISATION_FACILITY (ORG_ID, FACILITY_ID, NAME, DESCRIPTION)
                VALUES (v_org_id, SEQ_FACILITY_ID.NEXTVAL, v_facility_names(v_fac_pick), v_facility_desc(v_fac_pick));
            END LOOP;

            -- SERVICES (2 per org)
            FOR s IN 1 .. 2 LOOP
                v_svc_pick := MOD(d + k + s, 4) + 1;
                INSERT INTO ORGANISATION_SERVICE
                    (ORG_SER_ID, ORG_ID, FEE, CAPACITY, DURATION, AGE_GROUP, SERVICE_NAME, DESCRIPTION)
                VALUES (
                    SEQ_ORG_SERVICE_ID.NEXTVAL, v_org_id,
                    500 + (v_svc_pick * 200),
                    10 + (v_svc_pick * 2),
                    45 + (v_svc_pick * 15),
                    v_service_age(v_svc_pick),
                    v_service_names(v_svc_pick),
                    v_service_names(v_svc_pick) || ' sessions for children with developmental needs'
                );
            END LOOP;

            -- HIGH-PERMISSION HR ADMIN ("admin")
            v_user_id := SEQ_APP_USER_ID.NEXTVAL;
            INSERT INTO APP_USER (USER_ID, NAME, EMAIL, PASSWORD, PHONE)
            VALUES (v_user_id, v_districts(d) || ' Admin', 'admin' || v_user_id || '@auratest.local',
                    'Test@12345', '018' || LPAD(TO_CHAR(v_user_id), 8, '0'));
            INSERT INTO EMPLOYEE (EMPLOYEE_ID, ORG_ID, GENDER, STATUS, NID)
            VALUES (v_user_id, v_org_id, CASE MOD(v_user_id, 2) WHEN 0 THEN 'Male' ELSE 'Female' END,
                    'Active', '9' || LPAD(TO_CHAR(v_user_id), 9, '0'));
            v_high_hr_id := v_user_id;
            INSERT INTO HR_ADMIN (HR_ID, SUPERVISOR_ID, DEPARTMENT, REFERRAL_AUTHORITY, PERMISSION_LEVEL, STATUS)
            VALUES (v_high_hr_id, NULL, 'Administration', 'Authorized', 'High', 'Active');

            -- MEDIUM-PERMISSION HR
            v_user_id := SEQ_APP_USER_ID.NEXTVAL;
            INSERT INTO APP_USER (USER_ID, NAME, EMAIL, PASSWORD, PHONE)
            VALUES (v_user_id, v_districts(d) || ' HR Officer', 'hr' || v_user_id || '@auratest.local',
                    'Test@12345', '018' || LPAD(TO_CHAR(v_user_id), 8, '0'));
            INSERT INTO EMPLOYEE (EMPLOYEE_ID, ORG_ID, GENDER, STATUS, NID)
            VALUES (v_user_id, v_org_id, CASE MOD(v_user_id, 2) WHEN 0 THEN 'Male' ELSE 'Female' END,
                    'Active', '9' || LPAD(TO_CHAR(v_user_id), 9, '0'));
            INSERT INTO HR_ADMIN (HR_ID, SUPERVISOR_ID, DEPARTMENT, REFERRAL_AUTHORITY, PERMISSION_LEVEL, STATUS)
            VALUES (v_user_id, v_high_hr_id, 'Operations',
                    CASE MOD(d, 2) WHEN 0 THEN 'Authorized' ELSE 'Restricted' END, 'Medium', 'Active');

            -- LOW-PERMISSION HR
            v_user_id := SEQ_APP_USER_ID.NEXTVAL;
            INSERT INTO APP_USER (USER_ID, NAME, EMAIL, PASSWORD, PHONE)
            VALUES (v_user_id, v_districts(d) || ' HR Assistant', 'hr' || v_user_id || '@auratest.local',
                    'Test@12345', '018' || LPAD(TO_CHAR(v_user_id), 8, '0'));
            INSERT INTO EMPLOYEE (EMPLOYEE_ID, ORG_ID, GENDER, STATUS, NID)
            VALUES (v_user_id, v_org_id, CASE MOD(v_user_id, 2) WHEN 0 THEN 'Male' ELSE 'Female' END,
                    'Active', '9' || LPAD(TO_CHAR(v_user_id), 9, '0'));
            INSERT INTO HR_ADMIN (HR_ID, SUPERVISOR_ID, DEPARTMENT, REFERRAL_AUTHORITY, PERMISSION_LEVEL, STATUS)
            VALUES (v_user_id, v_high_hr_id, 'Front Desk', 'Restricted', 'Low', 'Active');

            -- SERVICE PROVIDERS (4 per org, one per specialization)
            FOR p IN 1 .. 4 LOOP
                v_user_id := SEQ_APP_USER_ID.NEXTVAL;
                INSERT INTO APP_USER (USER_ID, NAME, EMAIL, PASSWORD, PHONE)
                VALUES (v_user_id, v_districts(d) || ' ' || v_specializations(p),
                        'provider' || v_user_id || '@auratest.local', 'Test@12345',
                        '019' || LPAD(TO_CHAR(v_user_id), 8, '0'));
                INSERT INTO EMPLOYEE (EMPLOYEE_ID, ORG_ID, GENDER, STATUS, NID)
                VALUES (v_user_id, v_org_id, CASE MOD(v_user_id, 2) WHEN 0 THEN 'Male' ELSE 'Female' END,
                        'Active', '9' || LPAD(TO_CHAR(v_user_id), 9, '0'));
                INSERT INTO SERVICE_PROVIDER (PROVIDER_ID, SPECIALIZATION)
                VALUES (v_user_id, v_specializations(p));
            END LOOP;

            v_created := v_created + 1;
        END LOOP;

        COMMIT;  -- commit after each district so progress isn't lost on interruption
    END LOOP;

    DBMS_OUTPUT.PUT_LINE('Done. Organisations created this run: ' || v_created);
END;
/

-- Create one schedule for every bulk-generated provider that does not have one.
DECLARE
    TYPE t_str_list IS TABLE OF VARCHAR2(60);

    v_specializations t_str_list := t_str_list(
        'Speech Therapist','Occupational Therapist','Behavioral Therapist','Special Educator'
    );
    v_service_names t_str_list := t_str_list(
        'Speech Therapy','Occupational Therapy','Behavioral Therapy','Early Intervention Program'
    );
    v_days t_str_list := t_str_list(
        'Saturday','Sunday','Monday','Tuesday','Wednesday','Thursday','Friday'
    );

    v_spec_index NUMBER;
    v_org_ser_id NUMBER;
    v_exists NUMBER;
    v_day_pick NUMBER;
    v_start_time VARCHAR2(10);
    v_end_time VARCHAR2(10);
    v_created NUMBER := 0;

    CURSOR c_providers IS
        SELECT sp.PROVIDER_ID, sp.SPECIALIZATION, e.ORG_ID
          FROM SERVICE_PROVIDER sp
          JOIN EMPLOYEE e ON e.EMPLOYEE_ID = sp.PROVIDER_ID
          JOIN APP_USER u ON u.USER_ID = sp.PROVIDER_ID
         WHERE u.EMAIL LIKE 'provider%@%';
BEGIN
    FOR r IN c_providers LOOP
        SELECT COUNT(*) INTO v_exists
          FROM SCHEDULE
         WHERE PROVIDER_ID = r.PROVIDER_ID;

        CONTINUE WHEN v_exists > 0;

        v_spec_index := NULL;
        FOR i IN 1 .. v_specializations.COUNT LOOP
            IF v_specializations(i) = r.SPECIALIZATION THEN
                v_spec_index := i;
            END IF;
        END LOOP;

        v_org_ser_id := NULL;
        IF v_spec_index IS NOT NULL THEN
            BEGIN
                SELECT ORG_SER_ID INTO v_org_ser_id
                  FROM ORGANISATION_SERVICE
                 WHERE ORG_ID = r.ORG_ID
                   AND SERVICE_NAME = v_service_names(v_spec_index)
                   AND ROWNUM = 1;
            EXCEPTION
                WHEN NO_DATA_FOUND THEN
                    v_org_ser_id := NULL;
            END;
        END IF;

        IF v_org_ser_id IS NULL THEN
            BEGIN
                SELECT ORG_SER_ID INTO v_org_ser_id
                  FROM ORGANISATION_SERVICE
                 WHERE ORG_ID = r.ORG_ID
                   AND ROWNUM = 1;
            EXCEPTION
                WHEN NO_DATA_FOUND THEN
                    v_org_ser_id := NULL;
            END;
        END IF;

        CONTINUE WHEN v_org_ser_id IS NULL;

        v_day_pick := MOD(r.PROVIDER_ID, 7) + 1;
        IF MOD(r.PROVIDER_ID, 2) = 0 THEN
            v_start_time := '09:00 AM';
            v_end_time := '11:00 AM';
        ELSE
            v_start_time := '02:00 PM';
            v_end_time := '04:00 PM';
        END IF;

        INSERT INTO SCHEDULE
            (SCH_ID, PROVIDER_ID, ORG_SER_ID, START_TIME, END_TIME, AVAILABLE_DAY, STATUS)
        VALUES
            (SEQ_SCHEDULE_ID.NEXTVAL, r.PROVIDER_ID, v_org_ser_id,
             v_start_time, v_end_time, v_days(v_day_pick), 'Active');

        v_created := v_created + 1;
    END LOOP;

    COMMIT;
    DBMS_OUTPUT.PUT_LINE('Bulk provider schedules created: ' || v_created);
END;
/

-- Convert generated local test addresses into the login addresses used by
-- the staff directories. Re-running is safe because only .local rows change.
UPDATE APP_USER
   SET EMAIL = SUBSTR(EMAIL, 1, INSTR(EMAIL, '@') - 1) ||
               CASE MOD(USER_ID, 2)
                   WHEN 0 THEN '@gmail.com'
                   ELSE '@yahoo.com'
               END
 WHERE EMAIL LIKE '%@auratest.local';

UPDATE ORGANISATION
   SET OFFICIAL_EMAIL = SUBSTR(OFFICIAL_EMAIL, 1, INSTR(OFFICIAL_EMAIL, '@') - 1) ||
                        CASE MOD(ORG_ID, 2)
                            WHEN 0 THEN '@gmail.com'
                            ELSE '@yahoo.com'
                        END
 WHERE OFFICIAL_EMAIL LIKE '%@auratest.local';

COMMIT;

SET SERVEROUTPUT ON

-- ================================================================
-- Replaces the generic role-based names ("Bagerhat Admin",
-- "Bagerhat HR Officer", "Bagerhat Speech Therapist", etc.) on every
-- bulk-generated admin/HR/provider account with a realistic-looking
-- Bengali name, matched to their existing GENDER.
-- Only touches accounts identified by their email prefix
-- (admin%/hr%/provider%) -- the 5 original seed organisations'
-- real-named staff are never touched.
-- Deterministic: re-running always assigns the same name to the
-- same person (based on their USER_ID), so it's safe to re-run.
-- ================================================================
DECLARE
    TYPE t_str_list IS TABLE OF VARCHAR2(30);

    v_male_first t_str_list := t_str_list(
        'Rafiq','Kamal','Jamal','Habib','Anwar','Shakil','Mizanur','Rezaul','Faruk','Nasir',
        'Aminul','Zahid','Mahbub','Shahin','Rashed','Nazrul','Iqbal','Selim','Delwar','Motiur',
        'Shafiq','Ashraf','Mostafa','Zakir','Alamgir','Rafiqul','Golam','Nurul','Shamsul','Enamul',
        'Sirajul','Moinul','Aslam','Nazmul','Rubel','Sohel','Kamrul','Hasnat','Belal','Jasim'
    );
    v_female_first t_str_list := t_str_list(
        'Nasrin','Shirin','Farida','Rashida','Salma','Rehana','Yasmin','Nargis','Ferdousi','Shahnaz',
        'Rabeya','Nurjahan','Rokeya','Momtaz','Kohinoor','Suraiya','Parveen','Anwara','Halima','Rahima',
        'Sultana','Roksana','Shamima','Nazma','Marufa','Sabina','Jesmin','Laila','Ayesha','Rina',
        'Dilruba','Ruma','Tahmina','Israt','Farhana','Munira','Afroza','Taslima','Jharna','Rupa'
    );
    v_last t_str_list := t_str_list(
        'Hossain','Islam','Rahman','Ahmed','Khan','Chowdhury','Uddin','Alam','Karim','Haque',
        'Miah','Sarkar','Molla','Talukder','Sheikh','Akter','Bhuiyan','Kazi','Mondol','Pramanik'
    );

    CURSOR c_staff IS
        SELECT u.USER_ID, e.GENDER
          FROM APP_USER u
          JOIN EMPLOYEE e ON e.EMPLOYEE_ID = u.USER_ID
         WHERE u.EMAIL LIKE 'admin%@%'
            OR u.EMAIL LIKE 'hr%@%'
            OR u.EMAIL LIKE 'provider%@%';

    v_first     VARCHAR2(30);
    v_last_name VARCHAR2(30);
    v_updated   NUMBER := 0;
BEGIN
    FOR r IN c_staff LOOP
        IF UPPER(r.GENDER) = 'MALE' THEN
            v_first := v_male_first(MOD(r.USER_ID, v_male_first.COUNT) + 1);
        ELSE
            v_first := v_female_first(MOD(r.USER_ID, v_female_first.COUNT) + 1);
        END IF;
        v_last_name := v_last(MOD(r.USER_ID + 11, v_last.COUNT) + 1);

        UPDATE APP_USER
           SET NAME = v_first || ' ' || v_last_name
         WHERE USER_ID = r.USER_ID;

        v_updated := v_updated + 1;
    END LOOP;

    COMMIT;
    DBMS_OUTPUT.PUT_LINE('Names updated: ' || v_updated);
END;
/
