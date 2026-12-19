package com.sunshare.service;

import com.lowagie.text.Document;
import com.lowagie.text.Element;
import com.lowagie.text.Font;
import com.lowagie.text.FontFactory;
import com.lowagie.text.PageSize;
import com.lowagie.text.Paragraph;
import com.lowagie.text.Phrase;
import com.lowagie.text.pdf.PdfPCell;
import com.lowagie.text.pdf.PdfPTable;
import com.lowagie.text.pdf.PdfWriter;
import com.opencsv.CSVWriter;
import com.sunshare.dto.InsightDtos.*;
import com.sunshare.models.*;
import com.sunshare.enums.*;
import com.sunshare.exception.ResourceNotFoundException;
import com.sunshare.repository.*;
import com.sunshare.security.SecurityUtils;
import com.sunshare.security.UserPrincipal;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.awt.Color;
import java.io.ByteArrayOutputStream;
import java.io.OutputStreamWriter;
import java.math.BigDecimal;
import java.math.RoundingMode;
import java.nio.charset.StandardCharsets;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.format.DateTimeFormatter;
import java.util.*;

/**
 * Service computing {@code APPROVED}-only personal and community energy dashboards,
 * monthly trends, installation comparisons, Opportunity Board posts, emission reports, and CSV/PDF exports.
 */
@Service
@RequiredArgsConstructor
public class InsightAndReportService {

    private final EnergyReadingRepository readingRepository;
    private final InstallationRepository installationRepository;
    private final UserRepository userRepository;
    private final ResidenceRepository residenceRepository;
    private final CommunityRepository communityRepository;
    private final AnomalyRepository anomalyRepository;
    private final CommunityPostRepository postRepository;
    private final EmissionFactorRepository emissionFactorRepository;
    private final AuditLogService auditLogService;
    private final PredictionClientService predictionClientService;

    @Transactional(readOnly = true)
    public PersonalInsightResponse getPersonalInsights() {
        UserPrincipal current = SecurityUtils.getCurrentUser();
        Long residenceId = current.getResidenceId();

        BigDecimal consumption = residenceId != null
                ? readingRepository.sumApprovedByResidenceAndType(residenceId, ReadingType.CONSUMPTION)
                : BigDecimal.ZERO;
        BigDecimal generation = residenceId != null
                ? readingRepository.sumApprovedByResidenceAndType(residenceId, ReadingType.PRODUCTION)
                : BigDecimal.ZERO;
        BigDecimal netBalance = generation.subtract(consumption);

        long pending = residenceId != null ? readingRepository.countByResidenceIdAndStatus(residenceId, ReadingStatus.PENDING_REVIEW) : 0;
        long approved = residenceId != null ? readingRepository.countByResidenceIdAndStatus(residenceId, ReadingStatus.APPROVED) : 0;
        long rejected = residenceId != null ? readingRepository.countByResidenceIdAndStatus(residenceId, ReadingStatus.REJECTED) : 0;
        long installations = installationRepository.findByOwnerIdOrderByCreatedAtDesc(current.getId()).size();

        return PersonalInsightResponse.builder()
                .totalApprovedConsumptionKwh(consumption)
                .totalApprovedGenerationKwh(generation)
                .estimatedNetEnergyBalanceKwh(netBalance)
                .balanceDisclaimer("Estimated accounting balance (Generation - Consumption) from approved readings; not actual grid export.")
                .pendingReadingsCount(pending)
                .approvedReadingsCount(approved)
                .rejectedReadingsCount(rejected)
                .myInstallationsCount(installations)
                .build();
    }

    @Transactional(readOnly = true)
    public CommunityInsightResponse getCommunityInsights(LocalDate fromDate, LocalDate toDate) {
        Long communityId = SecurityUtils.getCurrentUser().getCommunityId();
        Community community = communityRepository.findById(communityId)
                .orElseThrow(() -> new ResourceNotFoundException("Community not found"));

        BigDecimal totalGen = readingRepository.sumApprovedByCommunityAndType(communityId, ReadingType.PRODUCTION, fromDate, toDate);
        BigDecimal totalCons = readingRepository.sumApprovedByCommunityAndType(communityId, ReadingType.CONSUMPTION, fromDate, toDate);
        BigDecimal estimatedSelfConsumption = totalGen.min(totalCons);

        long approvedInstallations = installationRepository.countByCommunityIdAndStatus(communityId, InstallationStatus.APPROVED);
        long prosumers = userRepository.countByCommunityIdAndRoleAndMemberType(communityId, Role.MEMBER, MemberType.PROSUMER);
        long consumers = userRepository.countByCommunityIdAndRoleAndMemberType(communityId, Role.MEMBER, MemberType.CONSUMER);
        long residences = residenceRepository.countByCommunityId(communityId);
        long pendingReadings = readingRepository.countByCommunityIdAndStatus(communityId, ReadingStatus.PENDING_REVIEW);
        long openAnomalies = anomalyRepository.countByCommunityIdAndStatus(communityId, AnomalyStatus.OPEN);

        long approvedReadings = readingRepository.countByCommunityIdAndStatus(communityId, ReadingStatus.APPROVED);
        double completeness = residences > 0 ? Math.min(100.0, (approvedReadings * 100.0) / residences) : 0.0;

        return CommunityInsightResponse.builder()
                .communityId(communityId)
                .communityName(community.getName())
                .totalApprovedGenerationKwh(totalGen)
                .totalApprovedConsumptionKwh(totalCons)
                .estimatedSelfConsumptionKwh(estimatedSelfConsumption)
                .registeredInstallationsCount(approvedInstallations)
                .activeProsumersCount(prosumers)
                .consumersCount(consumers)
                .totalResidencesCount(residences)
                .pendingReadingApprovalsCount(pendingReadings)
                .openAnomaliesCount(openAnomalies)
                .readingCompletenessPercent(Math.round(completeness * 100.0) / 100.0)
                .build();
    }

    @Transactional(readOnly = true)
    public List<MonthlyTrendPoint> getMonthlyTrends(LocalDate fromDate, LocalDate toDate) {
        Long communityId = SecurityUtils.getCurrentUser().getCommunityId();
        return aggregateMonthly(readingRepository.findApprovedByCommunityAndPeriod(communityId, fromDate, toDate));
    }

    @Transactional(readOnly = true)
    public ForecastResponse getCommunityForecast(int months) {
        Long communityId = SecurityUtils.getCurrentUser().getCommunityId();
        List<MonthlyTrendPoint> history = getMonthlyTrends(null, null);
        if (history.isEmpty()) {
            return emptyForecast("COMMUNITY", months);
        }
        Community community = communityId != null ? communityRepository.findById(communityId).orElse(null) : null;
        String location = community != null ? community.getCity() + ", " + community.getState() : null;
        double capKw = communityId != null
                ? installationRepository.findByCommunityIdAndStatus(communityId, InstallationStatus.APPROVED, Pageable.unpaged())
                        .stream().mapToDouble(i -> i.getCapacityKw().doubleValue()).sum()
                : 0.0;
        int resCount = communityId != null
                ? (int) Math.max(1, residenceRepository.countByCommunityId(communityId))
                : 1;
        ForecastResponse response = predictionClientService.predict("COMMUNITY", history, months, location, capKw, resCount);
        return maskProductionIfNoSolar(response, history, capKw);
    }

    @Transactional(readOnly = true)
    public ForecastResponse getPersonalForecast(int months) {
        UserPrincipal current = SecurityUtils.getCurrentUser();
        Long residenceId = current.getResidenceId();
        Long communityId = current.getCommunityId();
        List<MonthlyTrendPoint> history = residenceId != null
                ? aggregateMonthly(readingRepository.findApprovedByResidence(residenceId))
                : List.of();
        if (history.isEmpty()) {
            return emptyForecast("PERSONAL", months);
        }
        Community community = communityId != null ? communityRepository.findById(communityId).orElse(null) : null;
        String location = community != null ? community.getCity() + ", " + community.getState() : null;
        double capKw = installationRepository.findByOwnerIdOrderByCreatedAtDesc(current.getId())
                .stream()
                .filter(i -> i.getStatus() == InstallationStatus.APPROVED)
                .mapToDouble(i -> i.getCapacityKw().doubleValue())
                .sum();
        ForecastResponse response = predictionClientService.predict("PERSONAL", history, months, location, capKw, 1);
        return maskProductionIfNoSolar(response, history, capKw);
    }

    @Transactional(readOnly = true)
    public ForecastResponse getPlatformForecast(int months) {
        List<MonthlyTrendPoint> history = aggregateMonthly(
                readingRepository.findByStatusOrderByPeriodStartAsc(ReadingStatus.APPROVED)
        );
        if (history.isEmpty()) {
            return emptyForecast("PLATFORM", months);
        }
        double capKw = installationRepository.findAll()
                .stream()
                .filter(i -> i.getStatus() == InstallationStatus.APPROVED)
                .mapToDouble(i -> i.getCapacityKw().doubleValue())
                .sum();
        int resCount = (int) Math.max(1, residenceRepository.count());
        ForecastResponse response = predictionClientService.predict("PLATFORM", history, months, "India (Multi-Community)", capKw, resCount);
        return maskProductionIfNoSolar(response, history, capKw);
    }

    private ForecastResponse emptyForecast(String scope, int months) {
        return ForecastResponse.builder()
                .scope(scope)
                .method("No historical records")
                .disclaimer("No approved energy records found for this scope yet.")
                .forecasts(List.of())
                .build();
    }

    private ForecastResponse maskProductionIfNoSolar(ForecastResponse response, List<MonthlyTrendPoint> history, double capKw) {
        boolean hasProductionHistory = history.stream()
                .anyMatch(h -> h.getGenerationKwh() != null && h.getGenerationKwh().compareTo(BigDecimal.ZERO) > 0);
        if (capKw > 0 || hasProductionHistory || response == null || response.getForecasts() == null) {
            return response;
        }
        response.getForecasts().forEach(point -> {
            point.setPredictedGenerationKwh(BigDecimal.ZERO);
            BigDecimal cons = point.getPredictedConsumptionKwh() != null
                    ? point.getPredictedConsumptionKwh()
                    : BigDecimal.ZERO;
            point.setEstimatedNetBalanceKwh(cons.negate().setScale(2, RoundingMode.HALF_UP));
        });
        return response;
    }

    private List<MonthlyTrendPoint> aggregateMonthly(List<EnergyReading> readings) {
        DateTimeFormatter fmt = DateTimeFormatter.ofPattern("yyyy-MM");
        Map<String, BigDecimal[]> byMonth = new TreeMap<>();
        for (EnergyReading r : readings) {
            String month = r.getPeriodStart().format(fmt);
            byMonth.putIfAbsent(month, new BigDecimal[]{BigDecimal.ZERO, BigDecimal.ZERO});
            if (r.getReadingType() == ReadingType.PRODUCTION) {
                byMonth.get(month)[0] = byMonth.get(month)[0].add(r.getEffectiveKwh());
            } else {
                byMonth.get(month)[1] = byMonth.get(month)[1].add(r.getEffectiveKwh());
            }
        }

        return byMonth.entrySet().stream()
                .map(e -> MonthlyTrendPoint.builder()
                        .month(e.getKey())
                        .generationKwh(e.getValue()[0])
                        .consumptionKwh(e.getValue()[1])
                        .build())
                .toList();
    }

    @Transactional(readOnly = true)
    public List<InstallationSummaryPoint> getInstallationComparisons() {
        Long communityId = SecurityUtils.getCurrentUser().getCommunityId();
        return installationRepository.findByCommunityIdAndStatus(communityId, InstallationStatus.APPROVED)
                .stream()
                .map(inst -> InstallationSummaryPoint.builder()
                        .installationId(inst.getId())
                        .installationName(inst.getInstallationName())
                        .blockNumber(inst.getResidence().getBlockNumber())
                        .flatNumber(inst.getResidence().getFlatNumber())
                        .capacityKw(inst.getCapacityKw())
                        .approvedGenerationKwh(readingRepository.sumApprovedByInstallation(inst.getId()))
                        .build())
                .toList();
    }

    @Transactional
    public CommunityPostResponse createPost(CommunityPostRequest req) {
        UserPrincipal current = SecurityUtils.getCurrentUser();
        User author = userRepository.findById(current.getId())
                .orElseThrow(() -> new ResourceNotFoundException("User not found"));

        CommunityPost post = CommunityPost.builder()
                .community(author.getCommunity())
                .author(author)
                .title(req.getTitle().trim())
                .description(req.getDescription().trim())
                .category(req.getCategory())
                .purchaseType(req.getPurchaseType() != null && !req.getPurchaseType().isBlank() ? req.getPurchaseType().trim() : null)
                .memberLedNegotiation(req.getMemberLedNegotiation())
                .initiativeDetail(req.getInitiativeDetail() != null && !req.getInitiativeDetail().isBlank() ? req.getInitiativeDetail().trim() : null)
                .contactPhone(req.getContactPhone() != null && !req.getContactPhone().isBlank() ? req.getContactPhone().trim() : null)
                .status(current.getRole() == Role.COMMUNITY_MANAGER ? PostStatus.APPROVED : PostStatus.PENDING)
                .build();

        return toPostResponse(postRepository.save(post));
    }

    @Transactional(readOnly = true)
    public Page<CommunityPostResponse> listPosts(PostStatus status, Pageable pageable) {
        UserPrincipal current = SecurityUtils.getCurrentUser();
        Long communityId = current.getCommunityId();
        Page<CommunityPost> page;
        if (current.getRole() == Role.COMMUNITY_MANAGER) {
            page = status != null
                    ? postRepository.findByCommunityIdAndStatus(communityId, status, pageable)
                    : postRepository.findByCommunityId(communityId, pageable);
        } else {
            page = postRepository.findByCommunityIdAndStatus(communityId, PostStatus.APPROVED, pageable);
        }
        return page.map(this::toPostResponse);
    }

    @Transactional
    public CommunityPostResponse moderatePost(Long postId, PostModerationRequest req) {
        UserPrincipal manager = SecurityUtils.getCurrentUser();
        CommunityPost post = postRepository.findById(postId)
                .orElseThrow(() -> new ResourceNotFoundException("Community post not found"));
        SecurityUtils.assertSameCommunity(post.getCommunity().getId());

        post.setStatus(req.getStatus());
        CommunityPost saved = postRepository.save(post);
        auditLogService.log(manager.getId(), "POST_" + req.getStatus().name(), "CommunityPost", saved.getId(), "Moderated post");
        return toPostResponse(saved);
    }

    @Transactional(readOnly = true)
    public EmissionReportResponse getEmissionReport(LocalDate fromDate, LocalDate toDate) {
        Long communityId = SecurityUtils.getCurrentUser().getCommunityId();
        Community community = communityRepository.findById(communityId)
                .orElseThrow(() -> new ResourceNotFoundException("Community not found"));

        BigDecimal gen = readingRepository.sumApprovedByCommunityAndType(communityId, ReadingType.PRODUCTION, fromDate, toDate);
        BigDecimal cons = readingRepository.sumApprovedByCommunityAndType(communityId, ReadingType.CONSUMPTION, fromDate, toDate);

        Optional<EmissionFactor> factorOpt = emissionFactorRepository
                .findFirstByActiveTrueAndEffectiveFromLessThanEqualOrderByEffectiveFromDesc(LocalDate.now());

        BigDecimal factor = factorOpt.map(EmissionFactor::getFactorKgPerKwh).orElse(null);
        BigDecimal avoided = factor != null ? gen.multiply(factor).setScale(2, RoundingMode.HALF_UP) : null;

        return EmissionReportResponse.builder()
                .communityId(communityId)
                .communityName(community.getName())
                .fromDate(fromDate)
                .toDate(toDate)
                .approvedGenerationKwh(gen)
                .approvedConsumptionKwh(cons)
                .emissionFactorKgPerKwh(factor)
                .emissionFactorSource(factorOpt.map(EmissionFactor::getSource).orElse("No active emission factor configured"))
                .emissionFactorEffectiveFrom(factorOpt.map(EmissionFactor::getEffectiveFrom).orElse(null))
                .estimatedAvoidedEmissionsKgCo2(avoided)
                .methodologyDisclosure("Avoided emissions are estimated by multiplying approved renewable generation (kWh) by the configured grid emission factor. Figures represent informational estimates, not verified carbon credits.")
                .build();
    }

    @Transactional(readOnly = true)
    public byte[] exportEnergyReportCsv(LocalDate fromDate, LocalDate toDate) {
        List<MonthlyTrendPoint> trends = getMonthlyTrends(fromDate, toDate);
        EmissionReportResponse summary = getEmissionReport(fromDate, toDate);
        BigDecimal netBalance = summary.getApprovedGenerationKwh().subtract(summary.getApprovedConsumptionKwh());
        BigDecimal selfConsumed = summary.getApprovedGenerationKwh().min(summary.getApprovedConsumptionKwh());
        String periodLabel = (fromDate != null || toDate != null)
                ? (fromDate != null ? fromDate.toString() : "Start") + " to " + (toDate != null ? toDate.toString() : "Present")
                : "All Recorded Periods";
        String generatedAt = LocalDateTime.now().format(DateTimeFormatter.ofPattern("yyyy-MM-dd HH:mm"));

        try (ByteArrayOutputStream out = new ByteArrayOutputStream();
             CSVWriter writer = new CSVWriter(new OutputStreamWriter(out, StandardCharsets.UTF_8))) {
            writer.writeNext(new String[]{"SunShare Community Energy & Emissions Report"});
            writer.writeNext(new String[]{"Community", summary.getCommunityName()});
            writer.writeNext(new String[]{"Reporting Period", periodLabel});
            writer.writeNext(new String[]{"Generated At", generatedAt});
            writer.writeNext(new String[]{});

            writer.writeNext(new String[]{"SUMMARY METRICS", "VALUE", "NOTES"});
            writer.writeNext(new String[]{"Total Approved Generation (kWh)", summary.getApprovedGenerationKwh().toPlainString(), "Coordinator-approved solar production"});
            writer.writeNext(new String[]{"Total Approved Consumption (kWh)", summary.getApprovedConsumptionKwh().toPlainString(), "Coordinator-approved grid consumption"});
            writer.writeNext(new String[]{"Estimated Community Self-Consumption (kWh)", selfConsumed.toPlainString(), "min(Generation, Consumption)"});
            writer.writeNext(new String[]{"Net Energy Balance (kWh)", netBalance.toPlainString(), netBalance.compareTo(BigDecimal.ZERO) >= 0 ? "Surplus" : "Grid Deficit"});
            if (summary.getEstimatedAvoidedEmissionsKgCo2() != null) {
                writer.writeNext(new String[]{"Estimated Avoided CO2 (kg)", summary.getEstimatedAvoidedEmissionsKgCo2().toPlainString(),
                        "Factor: " + summary.getEmissionFactorKgPerKwh() + " kg CO2/kWh (" + summary.getEmissionFactorSource() + ")"});
            }
            writer.writeNext(new String[]{});

            writer.writeNext(new String[]{"Month", "Approved Generation (kWh)", "Approved Consumption (kWh)", "Net Balance (kWh)"});
            for (MonthlyTrendPoint p : trends) {
                BigDecimal mNet = p.getGenerationKwh().subtract(p.getConsumptionKwh());
                writer.writeNext(new String[]{
                        p.getMonth(),
                        p.getGenerationKwh().toPlainString(),
                        p.getConsumptionKwh().toPlainString(),
                        mNet.toPlainString()
                });
            }
            writer.writeNext(new String[]{
                    "TOTAL",
                    summary.getApprovedGenerationKwh().toPlainString(),
                    summary.getApprovedConsumptionKwh().toPlainString(),
                    netBalance.toPlainString()
            });
            writer.writeNext(new String[]{});
            writer.writeNext(new String[]{"Methodology Disclosure", summary.getMethodologyDisclosure()});
            writer.flush();
            return out.toByteArray();
        } catch (Exception ex) {
            throw new RuntimeException("Failed to export CSV report", ex);
        }
    }

    @Transactional(readOnly = true)
    public byte[] exportEnergyReportPdf(LocalDate fromDate, LocalDate toDate) {
        List<MonthlyTrendPoint> trends = getMonthlyTrends(fromDate, toDate);
        EmissionReportResponse summary = getEmissionReport(fromDate, toDate);
        BigDecimal netBalance = summary.getApprovedGenerationKwh().subtract(summary.getApprovedConsumptionKwh());
        BigDecimal selfConsumed = summary.getApprovedGenerationKwh().min(summary.getApprovedConsumptionKwh());
        String periodLabel = (fromDate != null || toDate != null)
                ? (fromDate != null ? fromDate.toString() : "Start") + " to " + (toDate != null ? toDate.toString() : "Present")
                : "All Recorded Periods";
        String generatedAt = LocalDateTime.now().format(DateTimeFormatter.ofPattern("yyyy-MM-dd HH:mm"));

        try (ByteArrayOutputStream out = new ByteArrayOutputStream()) {
            Document doc = new Document(PageSize.A4, 36, 36, 36, 36);
            PdfWriter.getInstance(doc, out);
            doc.open();

            Color navy = new Color(8, 44, 101);
            Color blueAccent = new Color(7, 84, 200);
            Color slateText = new Color(71, 85, 105);
            Color lightBg = new Color(248, 250, 252);
            Color softBlue = new Color(239, 246, 255);
            Color softGreen = new Color(240, 253, 244);
            Color borderGray = new Color(226, 232, 240);

            Font headerTitleFont = FontFactory.getFont(FontFactory.HELVETICA_BOLD, 17, Color.WHITE);
            Font headerSubFont = FontFactory.getFont(FontFactory.HELVETICA, 10, new Color(219, 234, 254));
            Font sectionFont = FontFactory.getFont(FontFactory.HELVETICA_BOLD, 11, navy);
            Font kpiLabelFont = FontFactory.getFont(FontFactory.HELVETICA_BOLD, 8, slateText);
            Font kpiValueFont = FontFactory.getFont(FontFactory.HELVETICA_BOLD, 13, navy);
            Font tableHeadFont = FontFactory.getFont(FontFactory.HELVETICA_BOLD, 9, Color.WHITE);
            Font cellFont = FontFactory.getFont(FontFactory.HELVETICA, 9, new Color(16, 24, 40));
            Font cellBoldFont = FontFactory.getFont(FontFactory.HELVETICA_BOLD, 9, navy);
            Font noteFont = FontFactory.getFont(FontFactory.HELVETICA, 8, slateText);

            // Header Banner
            PdfPTable banner = new PdfPTable(1);
            banner.setWidthPercentage(100);
            PdfPCell bannerCell = new PdfPCell();
            bannerCell.setBackgroundColor(navy);
            bannerCell.setBorderColor(navy);
            bannerCell.setPadding(16f);
            bannerCell.addElement(new Paragraph("SunShare — Community Energy & Emissions Report", headerTitleFont));
            bannerCell.addElement(new Paragraph(
                    summary.getCommunityName() + "  |  Period: " + periodLabel + "  |  Generated: " + generatedAt,
                    headerSubFont));
            banner.addCell(bannerCell);
            banner.setSpacingAfter(14f);
            doc.add(banner);

            // Summary KPI Cards
            Paragraph summaryHeading = new Paragraph("Executive Summary", sectionFont);
            summaryHeading.setSpacingAfter(6f);
            doc.add(summaryHeading);

            PdfPTable kpiTable = new PdfPTable(4);
            kpiTable.setWidthPercentage(100);
            kpiTable.setSpacingAfter(14f);
            addKpiCell(kpiTable, "APPROVED GENERATION", summary.getApprovedGenerationKwh() + " kWh", softGreen, borderGray, kpiLabelFont, kpiValueFont);
            addKpiCell(kpiTable, "APPROVED CONSUMPTION", summary.getApprovedConsumptionKwh() + " kWh", softBlue, borderGray, kpiLabelFont, kpiValueFont);
            addKpiCell(kpiTable, "SELF-CONSUMED", selfConsumed + " kWh", lightBg, borderGray, kpiLabelFont, kpiValueFont);
            addKpiCell(
                    kpiTable,
                    "EST. AVOIDED CO2",
                    summary.getEstimatedAvoidedEmissionsKgCo2() != null
                            ? summary.getEstimatedAvoidedEmissionsKgCo2() + " kg"
                            : "Not configured",
                    softGreen,
                    borderGray,
                    kpiLabelFont,
                    kpiValueFont
            );
            doc.add(kpiTable);

            // Monthly Breakdown Table
            Paragraph monthlyHeading = new Paragraph("Monthly Energy Breakdown", sectionFont);
            monthlyHeading.setSpacingAfter(6f);
            doc.add(monthlyHeading);

            PdfPTable table = new PdfPTable(4);
            table.setWidthPercentage(100);
            table.setWidths(new float[]{2.2f, 2.2f, 2.2f, 2.2f});

            String[] headers = {"Month", "Approved Generation (kWh)", "Approved Consumption (kWh)", "Net Balance (kWh)"};
            for (int i = 0; i < headers.length; i++) {
                PdfPCell hCell = new PdfPCell(new Phrase(headers[i], tableHeadFont));
                hCell.setBackgroundColor(blueAccent);
                hCell.setBorderColor(blueAccent);
                hCell.setPadding(8f);
                hCell.setHorizontalAlignment(i == 0 ? Element.ALIGN_LEFT : Element.ALIGN_RIGHT);
                table.addCell(hCell);
            }

            if (trends.isEmpty()) {
                PdfPCell emptyCell = new PdfPCell(new Phrase("No approved readings recorded in the selected period.", cellFont));
                emptyCell.setColspan(4);
                emptyCell.setPadding(12f);
                emptyCell.setHorizontalAlignment(Element.ALIGN_CENTER);
                emptyCell.setBorderColor(borderGray);
                table.addCell(emptyCell);
            } else {
                for (int idx = 0; idx < trends.size(); idx++) {
                    MonthlyTrendPoint p = trends.get(idx);
                    BigDecimal mNet = p.getGenerationKwh().subtract(p.getConsumptionKwh());
                    Color rowBg = (idx % 2 == 1) ? lightBg : Color.WHITE;
                    addDataCell(table, p.getMonth(), cellFont, rowBg, borderGray, Element.ALIGN_LEFT);
                    addDataCell(table, p.getGenerationKwh().toPlainString(), cellFont, rowBg, borderGray, Element.ALIGN_RIGHT);
                    addDataCell(table, p.getConsumptionKwh().toPlainString(), cellFont, rowBg, borderGray, Element.ALIGN_RIGHT);
                    addDataCell(table, mNet.toPlainString(), cellFont, rowBg, borderGray, Element.ALIGN_RIGHT);
                }
                addDataCell(table, "TOTAL", cellBoldFont, softBlue, borderGray, Element.ALIGN_LEFT);
                addDataCell(table, summary.getApprovedGenerationKwh().toPlainString(), cellBoldFont, softBlue, borderGray, Element.ALIGN_RIGHT);
                addDataCell(table, summary.getApprovedConsumptionKwh().toPlainString(), cellBoldFont, softBlue, borderGray, Element.ALIGN_RIGHT);
                addDataCell(table, netBalance.toPlainString(), cellBoldFont, softBlue, borderGray, Element.ALIGN_RIGHT);
            }
            table.setSpacingAfter(14f);
            doc.add(table);

            // Methodology & Emission Factor Footer
            PdfPTable footerBox = new PdfPTable(1);
            footerBox.setWidthPercentage(100);
            PdfPCell fCell = new PdfPCell();
            fCell.setBackgroundColor(lightBg);
            fCell.setBorderColor(borderGray);
            fCell.setPadding(10f);
            String factorText = summary.getEmissionFactorKgPerKwh() != null
                    ? "Grid Emission Factor: " + summary.getEmissionFactorKgPerKwh() + " kg CO2/kWh (" + summary.getEmissionFactorSource() + ")"
                    : "Grid Emission Factor: Not configured";
            fCell.addElement(new Paragraph(factorText, cellBoldFont));
            Paragraph disc = new Paragraph("Methodology Disclosure: " + summary.getMethodologyDisclosure(), noteFont);
            disc.setSpacingBefore(3f);
            fCell.addElement(disc);
            footerBox.addCell(fCell);
            doc.add(footerBox);

            doc.close();
            return out.toByteArray();
        } catch (Exception ex) {
            throw new RuntimeException("Failed to export PDF report", ex);
        }
    }

    private void addKpiCell(PdfPTable table, String label, String value, Color bg, Color border, Font labelFont, Font valueFont) {
        PdfPCell cell = new PdfPCell();
        cell.setBackgroundColor(bg);
        cell.setBorderColor(border);
        cell.setPadding(10f);
        Paragraph pLabel = new Paragraph(label, labelFont);
        pLabel.setSpacingAfter(4f);
        cell.addElement(pLabel);
        cell.addElement(new Paragraph(value, valueFont));
        table.addCell(cell);
    }

    private void addDataCell(PdfPTable table, String text, Font font, Color bg, Color border, int align) {
        PdfPCell cell = new PdfPCell(new Phrase(text, font));
        cell.setBackgroundColor(bg);
        cell.setBorderColor(border);
        cell.setPadding(7f);
        cell.setHorizontalAlignment(align);
        table.addCell(cell);
    }

    private CommunityPostResponse toPostResponse(CommunityPost p) {
        return CommunityPostResponse.builder()
                .id(p.getId())
                .communityId(p.getCommunity().getId())
                .authorId(p.getAuthor().getId())
                .authorName(p.getAuthor().getName())
                .title(p.getTitle())
                .description(p.getDescription())
                .category(p.getCategory())
                .purchaseType(p.getPurchaseType())
                .memberLedNegotiation(p.getMemberLedNegotiation())
                .initiativeDetail(p.getInitiativeDetail())
                .contactPhone(p.getContactPhone())
                .status(p.getStatus())
                .createdAt(p.getCreatedAt())
                .build();
    }
}
