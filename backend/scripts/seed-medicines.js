/**
 * Nạp danh mục thuốc thông dụng (dữ liệu demo): node scripts/seed-medicines.js
 * Bỏ qua thuốc đã có tên trong database nên chạy lại nhiều lần được, không ghi đè giá đã sửa.
 * GIÁ LÀ GIÁ MINH HOẠ, không phải giá bán hay giá đấu thầu. Không dùng làm tài liệu kê đơn.
 * Dùng database theo DB_* trong .env.
 */
require("dotenv").config({ quiet: true });
require("@babel/register");
const db = require("../src/models");

// [tên và hàm lượng, đơn vị, đơn giá (đ), công dụng]
const MEDICINES = `
# Giảm đau, hạ sốt, kháng viêm
Paracetamol 500mg|viên|1000|Giảm đau, hạ sốt
Paracetamol 650mg|viên|1500|Giảm đau, hạ sốt
Paracetamol 150mg (gói bột)|gói|3000|Hạ sốt cho trẻ em
Paracetamol 250mg (gói bột)|gói|3500|Hạ sốt cho trẻ em
Paracetamol 500mg + Codein 30mg|viên|4000|Giảm đau vừa đến nặng (thuốc kê đơn)
Paracetamol 325mg + Tramadol 37.5mg|viên|5000|Giảm đau vừa đến nặng (thuốc kê đơn)
Ibuprofen 400mg|viên|2000|Giảm đau, kháng viêm
Ibuprofen 100mg/5ml (hỗn dịch)|chai|45000|Hạ sốt, giảm đau cho trẻ em
Diclofenac 50mg|viên|1500|Giảm đau, kháng viêm
Diclofenac gel 1%|tuýp|45000|Bôi ngoài, giảm đau khớp
Meloxicam 7.5mg|viên|3000|Giảm đau, kháng viêm khớp
Meloxicam 15mg|viên|4500|Giảm đau, kháng viêm khớp
Celecoxib 200mg|viên|7000|Kháng viêm, giảm đau khớp
Etoricoxib 60mg|viên|12000|Kháng viêm, giảm đau khớp
Etoricoxib 90mg|viên|15000|Kháng viêm, giảm đau cấp
Naproxen 500mg|viên|4000|Giảm đau, kháng viêm
Piroxicam 20mg|viên|2500|Kháng viêm khớp
Methylprednisolone 4mg|viên|2000|Corticoid kháng viêm (thuốc kê đơn)
Methylprednisolone 16mg|viên|5000|Corticoid kháng viêm (thuốc kê đơn)
Prednisolone 5mg|viên|800|Corticoid kháng viêm (thuốc kê đơn)
Dexamethasone 0.5mg|viên|500|Corticoid kháng viêm (thuốc kê đơn)
Alpha chymotrypsin 4200 IU|viên|1500|Giảm phù nề

# Cơ xương khớp
Glucosamine 500mg|viên|4000|Hỗ trợ khớp
Glucosamine 1500mg (gói bột)|gói|9000|Hỗ trợ khớp
Diacerein 50mg|viên|5000|Điều trị thoái hoá khớp
Eperisone 50mg|viên|2500|Giãn cơ
Tolperisone 150mg|viên|3000|Giãn cơ
Colchicine 1mg|viên|1500|Điều trị cơn gút cấp
Allopurinol 300mg|viên|2000|Hạ acid uric
Febuxostat 40mg|viên|8000|Hạ acid uric
Alendronate 70mg|viên|35000|Điều trị loãng xương
Calcium + Vitamin D3|viên|3500|Bổ sung canxi
Calcitriol 0.25mcg|viên|3000|Vitamin D hoạt tính

# Kháng sinh, kháng virus, kháng nấm, trị giun
Amoxicillin 500mg|viên|2000|Kháng sinh nhóm penicillin
Amoxicillin 875mg + Acid clavulanic 125mg|viên|9000|Kháng sinh phổ rộng nhóm penicillin
Amoxicillin 250mg + Acid clavulanic 31.25mg (gói)|gói|7000|Kháng sinh cho trẻ em
Cephalexin 500mg|viên|2500|Kháng sinh cephalosporin thế hệ 1
Cefuroxime 500mg|viên|9000|Kháng sinh cephalosporin thế hệ 2
Cefixime 200mg|viên|6000|Kháng sinh cephalosporin thế hệ 3
Cefpodoxime 200mg|viên|8000|Kháng sinh cephalosporin thế hệ 3
Cefdinir 300mg|viên|9000|Kháng sinh cephalosporin thế hệ 3
Azithromycin 500mg|viên|10000|Kháng sinh nhóm macrolid
Clarithromycin 500mg|viên|8000|Kháng sinh nhóm macrolid
Ciprofloxacin 500mg|viên|3000|Kháng sinh nhóm quinolon
Levofloxacin 500mg|viên|6000|Kháng sinh nhóm quinolon
Metronidazole 250mg|viên|800|Kháng khuẩn kỵ khí, ký sinh trùng
Doxycycline 100mg|viên|1500|Kháng sinh nhóm tetracyclin
Clindamycin 300mg|viên|4000|Kháng sinh nhóm lincosamid
Nitrofurantoin 100mg|viên|2500|Nhiễm khuẩn đường tiểu
Fosfomycin 3g (gói)|gói|90000|Nhiễm khuẩn đường tiểu
Acyclovir 400mg|viên|2500|Kháng virus herpes
Acyclovir 800mg|viên|4500|Điều trị zona, thuỷ đậu
Oseltamivir 75mg|viên|30000|Kháng virus cúm
Fluconazole 150mg|viên|12000|Kháng nấm
Itraconazole 100mg|viên|9000|Kháng nấm
Albendazole 400mg|viên|8000|Trị giun
Mebendazole 500mg|viên|10000|Trị giun

# Tiêu hoá, gan mật
Omeprazole 20mg|viên|2500|Bảo vệ dạ dày
Esomeprazole 40mg|viên|7000|Giảm tiết acid dạ dày
Pantoprazole 40mg|viên|5000|Giảm tiết acid dạ dày
Rabeprazole 20mg|viên|6000|Giảm tiết acid dạ dày
Famotidine 40mg|viên|2000|Giảm tiết acid dạ dày
Nhôm hydroxyd + Magnesi hydroxyd (gói)|gói|3500|Trung hoà acid dạ dày
Sucralfate 1g|viên|2500|Bảo vệ niêm mạc dạ dày
Bismuth subsalicylate 262mg|viên|3000|Bảo vệ niêm mạc, hỗ trợ diệt H. pylori
Domperidone 10mg|viên|1500|Chống nôn
Metoclopramide 10mg|viên|800|Chống nôn
Drotaverine 40mg|viên|1500|Giảm co thắt
Alverine 60mg|viên|1500|Giảm co thắt đường tiêu hoá
Mebeverine 200mg|viên|5000|Hội chứng ruột kích thích
Trimebutine 100mg|viên|2500|Điều hoà nhu động ruột
Simethicone 80mg|viên|1500|Giảm đầy hơi
Itopride 50mg|viên|4000|Giảm khó tiêu
Loperamide 2mg|viên|800|Cầm tiêu chảy
Diosmectite 3g (gói)|gói|4500|Điều trị tiêu chảy
Racecadotril 100mg|viên|7000|Điều trị tiêu chảy cấp
Oresol|gói|3000|Bù nước và điện giải
Men vi sinh Bacillus clausii (ống)|ống|7000|Cân bằng vi khuẩn đường ruột
Lactulose 10g/15ml (gói)|gói|6000|Trị táo bón
Macrogol 4000 10g (gói)|gói|7000|Trị táo bón
Bisacodyl 5mg|viên|800|Nhuận tràng
Silymarin 140mg|viên|3500|Hỗ trợ chức năng gan
Ursodeoxycholic acid 300mg|viên|9000|Bệnh gan mật, sỏi mật

# Hô hấp, dị ứng, tai mũi họng
Loratadine 10mg|viên|1500|Chống dị ứng
Desloratadine 5mg|viên|3000|Chống dị ứng
Cetirizine 10mg|viên|1200|Chống dị ứng
Levocetirizine 5mg|viên|2500|Chống dị ứng
Fexofenadine 60mg|viên|2500|Chống dị ứng
Fexofenadine 180mg|viên|5000|Chống dị ứng
Chlorpheniramine 4mg|viên|300|Chống dị ứng (gây buồn ngủ)
Acetylcysteine 200mg (gói)|gói|2000|Long đờm
Bromhexine 8mg|viên|700|Long đờm
Ambroxol 30mg|viên|1200|Long đờm
Carbocisteine 375mg|viên|2000|Long đờm
Dextromethorphan 15mg|viên|800|Giảm ho khan
Salbutamol 100mcg (bình xịt)|bình xịt|85000|Giãn phế quản, cắt cơn hen
Salbutamol 2.5mg (ống khí dung)|ống|9000|Giãn phế quản khí dung
Budesonide 0.5mg (ống khí dung)|ống|18000|Corticoid khí dung
Budesonide + Formoterol 160/4.5mcg (bình hít)|bình xịt|320000|Kiểm soát hen, COPD
Salmeterol + Fluticasone 25/250mcg (bình xịt)|bình xịt|280000|Kiểm soát hen, COPD
Montelukast 10mg|viên|5000|Dự phòng hen, viêm mũi dị ứng
Montelukast 4mg (viên nhai)|viên|4500|Dự phòng hen cho trẻ em
Theophylline 100mg|viên|1000|Giãn phế quản
Xylometazoline 0.05% (xịt mũi)|lọ|30000|Giảm nghẹt mũi
Fluticasone furoate 27.5mcg (xịt mũi)|lọ|180000|Viêm mũi dị ứng
Natri clorid 0.9% (nhỏ mắt, mũi)|lọ|5000|Vệ sinh mắt, mũi

# Tim mạch, huyết áp, mỡ máu
Amlodipine 5mg|viên|1500|Hạ huyết áp
Nifedipine 30mg phóng thích kéo dài|viên|4000|Hạ huyết áp
Losartan 50mg|viên|2500|Hạ huyết áp
Valsartan 80mg|viên|4000|Hạ huyết áp
Telmisartan 40mg|viên|3500|Hạ huyết áp
Irbesartan 150mg|viên|4000|Hạ huyết áp
Perindopril 5mg|viên|4500|Hạ huyết áp, suy tim
Enalapril 5mg|viên|1000|Hạ huyết áp, suy tim
Bisoprolol 2.5mg|viên|2000|Tim mạch, huyết áp
Bisoprolol 5mg|viên|2500|Tim mạch, huyết áp
Metoprolol 50mg|viên|2000|Tim mạch, huyết áp
Hydrochlorothiazide 25mg|viên|500|Lợi tiểu, hạ huyết áp
Indapamide 1.5mg|viên|3000|Lợi tiểu, hạ huyết áp
Furosemide 40mg|viên|600|Lợi tiểu
Spironolactone 25mg|viên|1500|Lợi tiểu giữ kali
Atorvastatin 10mg|viên|2000|Hạ mỡ máu
Atorvastatin 20mg|viên|3000|Hạ mỡ máu
Rosuvastatin 10mg|viên|4000|Hạ mỡ máu
Simvastatin 20mg|viên|1500|Hạ mỡ máu
Fenofibrate 160mg|viên|3500|Hạ triglycerid
Aspirin 81mg|viên|500|Chống kết tập tiểu cầu
Clopidogrel 75mg|viên|3500|Chống kết tập tiểu cầu
Trimetazidine 35mg phóng thích kéo dài|viên|2500|Hỗ trợ điều trị đau thắt ngực
Isosorbide mononitrate 60mg|viên|3500|Dự phòng đau thắt ngực
Nitroglycerin 2.6mg|viên|2500|Đau thắt ngực

# Nội tiết, đái tháo đường, tuyến giáp
Metformin 500mg|viên|1000|Đái tháo đường típ 2
Metformin 850mg|viên|1500|Đái tháo đường típ 2
Gliclazide 30mg phóng thích kéo dài|viên|2500|Đái tháo đường típ 2
Gliclazide 60mg phóng thích kéo dài|viên|4000|Đái tháo đường típ 2
Glimepiride 2mg|viên|2000|Đái tháo đường típ 2
Sitagliptin 100mg|viên|16000|Đái tháo đường típ 2
Empagliflozin 10mg|viên|22000|Đái tháo đường típ 2
Dapagliflozin 10mg|viên|19000|Đái tháo đường típ 2
Insulin người tác dụng trung gian (NPH) 100 IU/ml|lọ|95000|Đái tháo đường (thuốc kê đơn)
Insulin glargine 100 IU/ml (bút tiêm)|bút|260000|Đái tháo đường (thuốc kê đơn)
Levothyroxine 50mcg|viên|800|Suy giáp
Levothyroxine 100mcg|viên|1200|Suy giáp
Thiamazole 5mg|viên|1000|Cường giáp

# Thần kinh, tâm thần
Betahistine 16mg|viên|2500|Giảm chóng mặt
Flunarizine 5mg|viên|2000|Phòng đau nửa đầu, chóng mặt
Cinnarizine 25mg|viên|700|Chóng mặt, rối loạn tiền đình
Acetyl leucine 500mg|viên|3000|Giảm chóng mặt
Piracetam 800mg|viên|2000|Hỗ trợ tuần hoàn não
Ginkgo biloba 80mg|viên|3000|Hỗ trợ tuần hoàn não
Gabapentin 300mg|viên|4000|Đau thần kinh
Pregabalin 75mg|viên|6000|Đau thần kinh
Carbamazepine 200mg|viên|1500|Động kinh, đau dây thần kinh
Valproate natri 500mg|viên|4500|Động kinh (thuốc kê đơn)
Amitriptyline 25mg|viên|800|Trầm cảm, đau mạn tính (thuốc kê đơn)
Sertraline 50mg|viên|5000|Trầm cảm, lo âu (thuốc kê đơn)
Escitalopram 10mg|viên|7000|Trầm cảm, lo âu (thuốc kê đơn)
Rotundin 30mg|viên|800|An thần nhẹ, hỗ trợ giấc ngủ
Melatonin 3mg|viên|4000|Hỗ trợ giấc ngủ

# Sản phụ khoa, tiết niệu
Sắt fumarat + Acid folic|viên|1500|Bổ máu, dùng cho thai kỳ
Acid folic 5mg|viên|500|Bổ sung acid folic
Progesterone 200mg|viên|12000|Bổ sung nội tiết (thuốc kê đơn)
Clotrimazole 500mg (viên đặt)|viên|25000|Nấm âm đạo
Metronidazole + Neomycin + Nystatin (viên đặt)|viên|9000|Viêm âm đạo
Tamsulosin 0.4mg|viên|6000|Phì đại tuyến tiền liệt

# Da liễu
Hydrocortisone 1% (kem)|tuýp|25000|Viêm da nhẹ
Betamethasone 0.05% (kem)|tuýp|30000|Viêm da (thuốc kê đơn)
Mupirocin 2% (mỡ)|tuýp|60000|Nhiễm khuẩn da
Acid fusidic 2% (kem)|tuýp|65000|Nhiễm khuẩn da
Clotrimazole 1% (kem)|tuýp|20000|Nấm da
Ketoconazole 2% (kem)|tuýp|25000|Nấm da
Adapalene 0.1% (gel)|tuýp|110000|Trị mụn
Benzoyl peroxide 5% (gel)|tuýp|95000|Trị mụn
Povidon iod 10% (dung dịch)|chai|30000|Sát khuẩn ngoài da

# Mắt
Tobramycin 0.3% (nhỏ mắt)|lọ|40000|Nhiễm khuẩn mắt
Ofloxacin 0.3% (nhỏ mắt)|lọ|45000|Nhiễm khuẩn mắt
Natri hyaluronat 0.1% (nhỏ mắt)|lọ|65000|Khô mắt
Olopatadine 0.1% (nhỏ mắt)|lọ|120000|Viêm kết mạc dị ứng
Timolol 0.5% (nhỏ mắt)|lọ|55000|Tăng nhãn áp

# Vitamin và khoáng chất
Vitamin C 500mg|viên|1000|Bổ sung vitamin C
Vitamin B1 + B6 + B12|viên|1500|Bổ sung vitamin nhóm B
Vitamin D3 1000 IU|viên|2000|Bổ sung vitamin D
Magnesi + Vitamin B6|viên|2000|Bổ sung magnesi
Kẽm gluconat 10mg|viên|1500|Bổ sung kẽm
Kali clorid 600mg|viên|2000|Bổ sung kali
`;

const parse = (text) =>
  text.split("\n").map((l) => l.trim()).filter((l) => l && !l.startsWith("#")).map((l) => {
    const [name, unit, price, description] = l.split("|");
    return { name, unit, price: Number(price), description, isActive: true };
  });

const run = async () => {
  const all = parse(MEDICINES);
  const have = new Set((await db.Medicine.findAll({ attributes: ["name"], raw: true })).map((m) => m.name.trim().toLowerCase()));
  const fresh = all.filter((m) => !have.has(m.name.toLowerCase()));
  if (fresh.length) await db.Medicine.bulkCreate(fresh);
  console.log(`Danh sách có ${all.length} thuốc, thêm mới ${fresh.length}, database hiện có ${await db.Medicine.count()}.`);
  await db.sequelize.close();
};

if (require.main === module) run().catch((e) => { console.error(e.message); process.exit(1); });
module.exports = { parse, MEDICINES };
